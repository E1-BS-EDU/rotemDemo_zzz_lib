let isRefreshing = false;
let refreshQueue = [];
let loadingCnt = 0;

const getPortalLoginUrl = () => {
    if (typeof window !== "undefined") {
        if (window.LOGIN_URL) return window.LOGIN_URL;
        if (window.MAIN_PORTAL_URL)
            return `${String(window.MAIN_PORTAL_URL).replace(/\/$/, "")}/login`;
    }
    return `${location.protocol}//${location.hostname}:9001/login`;
};

const redirectToLogin = () => {
    const loginUrl = getPortalLoginUrl();
    try {
        if (window.top && window.top.location) {
            window.top.location.href = loginUrl;
            return;
        }
    } catch (e) {
        // ignore and fallback to current window
    }
    window.location.href = loginUrl;
};

const getAuthRefreshUrl = () => {
    if (typeof window !== "undefined" && window.AUTH_REFRESH_URL) {
        return window.AUTH_REFRESH_URL;
    }

    const refreshPath = "/api/auth/reissue";
    if (typeof window !== "undefined" && typeof window.apiUrl === "function") {
        return window.apiUrl(refreshPath);
    }
    return refreshPath;
};

const showLoading = () => {
    loadingCnt++;
    $("#wrap-loading").show();
};

const hideLoading = () => {
    if (--loadingCnt === 0) $("#wrap-loading").hide();
};

function handleAjaxError(xhr, ajaxconfig, finalAjaxConfig) {
    if (xhr.status === 401) {
        if (ajaxconfig.skipAuthRefresh) {
            if (ajaxconfig.error) ajaxconfig.error(xhr);
            return;
        }
        handle401(() => $.ajax(finalAjaxConfig));
        return;
    }

    if (xhr.status === 403) {
        redirectToLogin();
        return;
    }

    if (ajaxconfig.error) {
        ajaxconfig.error(xhr);
    }
}

ajax = (ajaxconfig, Dcallback) => {
    if (!ajaxconfig) {
        alert("param(1) ajax config data required");
        return;
    } else if (!ajaxconfig.url) {
        alert("param(1).url required");
        return;
    } else if (!ajaxconfig.data) {
        alert("param(1).data required");
    } else if (!Dcallback) {
        alert("param(2) callback function required");
        return;
    }
    
    let reqData = null;
    let reqUrl = ajaxconfig.url;

    if (typeof window !== "undefined" && typeof window.apiUrl === "function") {
        reqUrl = window.apiUrl(reqUrl);
    }

    ajaxconfig.data.lang = localStorage.getItem("lang") ?? "ko";

    let type = ajaxconfig.method ? ajaxconfig.method : "post";
    if (type == 'get' || type == "delete") {
        reqUrl = reqUrl + "?" + $.param(ajaxconfig.data);
    } else {
        reqData = JSON.stringify(ajaxconfig.data);
    }

    let finalAjaxConfig = {
        url: reqUrl,
        method: type,
        contentType: 'application/json',
        async: ajaxconfig.async ?? false,
        data: reqData,
        xhrFields: { withCredentials: true },
        success: (rData) => { if (Dcallback) Dcallback(rData); },
        beforeSend: showLoading,
        complete: hideLoading,
        error: (xhr) => handleAjaxError(xhr, ajaxconfig, finalAjaxConfig)
    };

    $.ajax(finalAjaxConfig);
}

// 파일 업로드용 AJAX (FormData 지원)
ajax.file = (ajaxconfig, Dcallback) => {
    if (!ajaxconfig) {
        alert("param(1) ajax config data required");
        return;
    } else if (!ajaxconfig.url) {
        alert("param(1).url required");
        return;
    } else if (!ajaxconfig.data) {
        alert("param(1).data required");
    } else if (!Dcallback) {
        alert("param(2) callback function required");
        return;
    }

    let reqUrl = ajaxconfig.url;

    if (typeof window !== "undefined" && typeof window.apiUrl === "function") {
        reqUrl = window.apiUrl(reqUrl);
    }

    let type = ajaxconfig.method ? ajaxconfig.method : "post";

    let finalAjaxConfig = {
        url: reqUrl,
        method: type,
        data: ajaxconfig.data, // FormData 객체
        processData: false,
        contentType: false,
        async: ajaxconfig.async ?? true,
        xhrFields: { withCredentials: true },
        success: (rData) => { if (Dcallback) Dcallback(rData); },
        beforeSend: showLoading,
        complete: hideLoading,
        error: (xhr) => handleAjaxError(xhr, ajaxconfig, finalAjaxConfig)
    };

    $.ajax(finalAjaxConfig);
}

ajax.refreshToken = () => {
    return $.ajax({
        url: getAuthRefreshUrl(),
        method: "POST",
        xhrFields: { withCredentials: true }
    });
}

function handle401(retryFn) {
    if (isRefreshing) {
        refreshQueue.push(retryFn);
        return;
    }

    isRefreshing = true;

    ajax.refreshToken()
        .done(() => {
            refreshQueue.forEach(fn => fn());
            refreshQueue = [];
            retryFn();
        })
        .fail(() => {
            refreshQueue = [];
            redirectToLogin();
        })
        .always(() => {
            isRefreshing = false;
        });
}
