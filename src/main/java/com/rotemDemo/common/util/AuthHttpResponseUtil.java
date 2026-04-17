package com.rotemDemo.common.util;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

public final class AuthHttpResponseUtil {

    private static final String UNAUTHORIZED_JSON =
            "{\"success\":false,\"code\":\"401\",\"message\":\"세션이 만료되었습니다.\"}";

    private AuthHttpResponseUtil() {
    }

    public static void respondUnauthorizedOrRedirect(
            HttpServletRequest request,
            HttpServletResponse response,
            String redirectUrl
    ) throws IOException {
        if (isAjaxRequest(request)) {
            writeUnauthorizedJson(response);
            return;
        }

        response.sendRedirect(redirectUrl);
    }

    public static void writeUnauthorizedJson(HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("X-Auth-Expired", "Y");
        response.getWriter().write(UNAUTHORIZED_JSON);
    }

    public static boolean isAjaxRequest(HttpServletRequest request) {
        String requestedWith = request.getHeader("X-Requested-With");
        if ("XMLHttpRequest".equalsIgnoreCase(requestedWith)) {
            return true;
        }

        String contentType = request.getContentType();
        if (contentType != null && contentType.toLowerCase().contains("application/json")) {
            return true;
        }

        String accept = request.getHeader("Accept");
        return accept != null && accept.toLowerCase().contains("application/json");
    }
}
