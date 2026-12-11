package com.pnimac.gateway.logging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;

import reactor.core.publisher.Mono;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class ApiRequestLoggingFilter implements WebFilter {

    private static final Logger LOG =
            LoggerFactory.getLogger(ApiRequestLoggingFilter.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        return Mono.defer(() -> {
            if (exchange.getRequest().getPath()
                    .pathWithinApplication().value().startsWith("/api/")) {
                LOG.info("event=http_request_received method={}",
                        exchange.getRequest().getMethod());
            }
            return chain.filter(exchange);
        });
    }
}
