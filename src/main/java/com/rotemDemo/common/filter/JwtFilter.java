package com.rotemDemo.common.filter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import com.rotemDemo.common.util.AuthHttpResponseUtil;
import com.rotemDemo.zzz.lib.common.util.JwtUtil;

public class JwtFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtFilter.class);
    private static final String REFRESH_COOKIE_NAME = "RefreshToken";

    private static final List<String> DEFAULT_PUBLIC_PREFIXES = List.of(
        "/css", "/js", "/images", "/vendor", "/error"
    );

    private final JwtUtil jwtUtil;
    private final String unauthorizedRedirectUrl;
    private final List<String> publicPrefixes;

    public JwtFilter(JwtUtil jwtUtil, String unauthorizedRedirectUrl) {
        this(jwtUtil, unauthorizedRedirectUrl, List.of());
    }

    public JwtFilter(JwtUtil jwtUtil, String unauthorizedRedirectUrl, List<String> extraPublicPrefixes) {
        this.jwtUtil = jwtUtil;
        this.unauthorizedRedirectUrl = unauthorizedRedirectUrl;
        List<String> combined = new ArrayList<>(DEFAULT_PUBLIC_PREFIXES);
        combined.addAll(extraPublicPrefixes);
        this.publicPrefixes = Collections.unmodifiableList(combined);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {

        String method = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method)) {
            chain.doFilter(request, response);
            return;
        }

        String requestURI = request.getRequestURI();
        if (isPublicResource(requestURI)) {
            chain.doFilter(request, response);
            return;
        }

        String token = resolveToken(request);
        log.info("token = {}", token);
        log.info("validate = {}", jwtUtil.validateToken(token));
        
        // 1. 토큰이 아예 없는 경우
        if (token == null) {
            if (hasRefreshToken(request)) {
                log.info("토큰 없음 but RefreshToken 있음 (URI: {}) → 통과", requestURI);
                chain.doFilter(request, response);
                return;
            }
            log.warn("토큰 없음 (URI: {}) - 접근 거부 처리", requestURI);
            handleUnauthorized(request, response);
            return;
        }

        // 2. 토큰은 있지만 유효하지 않은 경우
        if (!jwtUtil.validateToken(token)) {
            if (hasRefreshToken(request)) {
                log.info("토큰 만료 but RefreshToken 있음 (URI: {}) → 통과", requestURI);
                chain.doFilter(request, response);
                return;
            }
            log.warn("유효하지 않은 토큰 - 쿠키 삭제 및 리다이렉트");
            removeCookie(response);
            handleUnauthorized(request, response);
            return;
        }

        // 3. 토큰이 유효한 경우 → SecurityContext에 인증 저장
        String userId = jwtUtil.getUserIdFromToken(token);
        if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(userId, null, Collections.emptyList());
            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(auth);
        }

        chain.doFilter(request, response);
    }

    private boolean isPublicResource(String uri) {
        if ("/favicon.ico".equals(uri)) return true;
        for (String prefix : publicPrefixes) {
            if (uri.startsWith(prefix)) return true;
        }
        return false;
    }

    private void handleUnauthorized(HttpServletRequest request, HttpServletResponse response) throws IOException {
        AuthHttpResponseUtil.respondUnauthorizedOrRedirect(request, response, unauthorizedRedirectUrl);
    }

    private void removeCookie(HttpServletResponse response) {
        Cookie cookie = new Cookie("Authorization", null);
        cookie.setPath("/");
        cookie.setMaxAge(0);
        response.addCookie(cookie);
    }

    private boolean hasRefreshToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return false;
        for (Cookie c : cookies) {
            if (REFRESH_COOKIE_NAME.equals(c.getName()) && c.getValue() != null && !c.getValue().isEmpty()) {
                return true;
            }
        }
        return false;
    }

    private String resolveToken(HttpServletRequest request) {
        if (request.getCookies() != null) {
            for (Cookie c : request.getCookies()) {
                if ("Authorization".equals(c.getName())) {
                    return c.getValue();
                }
            }
        }
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
