package com.pnimac.gateway.logging;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicBoolean;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import reactor.core.publisher.Mono;

class ApiRequestLoggingFilterTest {

    private final ApiRequestLoggingFilter filter = new ApiRequestLoggingFilter();
    private final Logger logger =
            (Logger) LoggerFactory.getLogger(ApiRequestLoggingFilter.class);
    private ListAppender<ILoggingEvent> appender;
    private Level previousLevel;

    @BeforeEach
    void captureLogs() {
        previousLevel = logger.getLevel();
        logger.setLevel(Level.INFO);
        appender = new ListAppender<>();
        appender.start();
        logger.addAppender(appender);
    }

    @AfterEach
    void restoreLogger() {
        logger.detachAppender(appender);
        appender.stop();
        logger.setLevel(previousLevel);
    }

    @Test
    void logsOnSubscriptionWithoutSensitiveRequestData() {
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.post("/api/auth/login?token=query-secret")
                        .header("Authorization", "Bearer header-secret")
                        .body("{\"password\":\"body-secret\"}"));
        var called = new AtomicBoolean();

        Mono<Void> result = filter.filter(exchange, current -> {
            assertThat(current).isSameAs(exchange);
            called.set(true);
            return Mono.empty();
        });

        assertThat(appender.list).isEmpty();
        assertThat(called.get()).isFalse();
        result.block(Duration.ofSeconds(1));
        assertThat(called.get()).isTrue();
        assertThat(appender.list)
                .extracting(ILoggingEvent::getFormattedMessage)
                .containsExactly("event=http_request_received method=POST");
    }

    @Test
    void skipsManagementRequestsButContinuesChain() {
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/actuator/health/readiness"));
        var called = new AtomicBoolean();

        filter.filter(exchange, current -> {
            called.set(true);
            return Mono.empty();
        }).block(Duration.ofSeconds(1));

        assertThat(called.get()).isTrue();
        assertThat(appender.list).isEmpty();
    }

    @Test
    void preservesDownstreamFailureAndLogsReceiptOnce() {
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/post/getAllPosts"));
        var failure = new IllegalStateException("downstream failure");

        assertThatThrownBy(() -> filter.filter(
                exchange, current -> Mono.error(failure))
                .block(Duration.ofSeconds(1)))
                .isSameAs(failure);
        assertThat(appender.list)
                .extracting(ILoggingEvent::getFormattedMessage)
                .containsExactly("event=http_request_received method=GET");
    }
}
