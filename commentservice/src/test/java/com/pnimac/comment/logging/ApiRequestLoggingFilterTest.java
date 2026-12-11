package com.pnimac.comment.logging;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import jakarta.servlet.ServletException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;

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
    void logsApiMethodWithoutSensitiveRequestData() throws Exception {
        var request = new MockHttpServletRequest("POST", "/api/auth/login");
        request.setQueryString("token=query-secret");
        request.addHeader("Authorization", "Bearer header-secret");
        request.setContent("{\"password\":\"body-secret\"}".getBytes(
                java.nio.charset.StandardCharsets.UTF_8));
        var chain = new MockFilterChain();

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        assertThat(chain.getRequest()).isSameAs(request);
        assertThat(appender.list)
                .extracting(ILoggingEvent::getFormattedMessage)
                .containsExactly("event=http_request_received method=POST");
    }

    @Test
    void skipsManagementRequestsButContinuesChain() throws Exception {
        var request = new MockHttpServletRequest(
                "GET", "/actuator/health/readiness");
        var chain = new MockFilterChain();

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        assertThat(chain.getRequest()).isSameAs(request);
        assertThat(appender.list).isEmpty();
    }

    @Test
    void preservesDownstreamFailureAndLogsReceiptOnce() {
        var request = new MockHttpServletRequest("GET", "/api/post/getAllPosts");
        var failure = new ServletException("downstream failure");

        assertThatThrownBy(() -> filter.doFilter(
                request, new MockHttpServletResponse(),
                (req, res) -> { throw failure; }))
                .isSameAs(failure);
        assertThat(appender.list)
                .extracting(ILoggingEvent::getFormattedMessage)
                .containsExactly("event=http_request_received method=GET");
    }
}
