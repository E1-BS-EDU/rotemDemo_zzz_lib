let currentCallback;
let currentType;
let gridData = [];

const getWdcBaseUrl = () => {
    if (typeof window !== "undefined" && window.WDC_URL) {
        return String(window.WDC_URL).replace(/\/$/, "");
    }
    return `${location.protocol}//${location.hostname}:8082`;
};

const searchConfig = {
    EMP: {
        title: "사원 검색",
        url: "/api/unit/if-zzz-empl-001",
        class: "personnel-search",
        columns: [
            { header: "사번", name: "empId", search: true },
            { header: "사원명", name: "empNm", search: true },
            { header: "부서명", name: "deptNm", search: false },
            { header: "직급", name: "jobNm", search: false },
        ],
    },
    DEPT: {
        title: "부서 검색",
        url: "/api/unit/if-zzz-dept-001",
        class: "",
        columns: [
            { header: "부서코드", name: "deptCd", search: true },
            { header: "부서명", name: "deptNm", search: true },
        ],
    },
    CLIENT: {
        title: "거래처 검색",
        url: `${getWdcBaseUrl()}/api/unit/if-wdc-cust-001`,
        class: "vendor-search",
        columns: [
            { header: "거래처코드", name: "clientCd", search: true },
            { header: "거래처명", name: "clientNm", search: true },
            { header: "담당자명", name: "empNm", search: false },
        ],
    },
    PROJECT: {
        title: "프로젝트 검색",
        url: "/api/unit/if-zzz-project-001",
        class: "project-search",
        columns: [
            { header: "프로젝트코드", name: "projectCd", search: true },
            { header: "프로젝트명", name: "projectNm", search: true },
            { header: "담당자", name: "empNm", search: false },
            { header: "프로젝트기간", name: "projectDate", search: false },
        ],
    },
    CATEGORY: {
        title: "분류코드 검색",
        url: `${getWdcBaseUrl()}/api/unit/if-wdc-base-001`,
        class: "code-search",
        columns: [
            { header: "대분류명", name: "upCategoryNm", search: true },
            { header: "분류코드", name: "categoryCd", search: true },
            { header: "분류명", name: "categoryNm", search: true },
            { header: "내용", name: "remark", search: true },
            { header: "상세내용", name: "remarkDetail", search: false, hidden: true },
        ],
    },
};

const getGridData = (url) => {
    return new Promise((resolve, reject) => {
        ajax(
            {
                url: window.apiUrl(url),
                method: "POST",
                data: {}
            },
            (result) => {
                gridData = result?.data || [];
                resolve(gridData);
            },
            (err) => reject(err)
        );
    });
};

const initCommonGrid = async (type) => {
    const config = searchConfig[type];
    const headHtml = createHeaderHtml(config);
    $("#commonGridHeader").html(headHtml);
    gridData = await getGridData(config.url);
    searchCommon();
};

const createRowHtml = (row, config) => {
    const columnsHtml = config.columns
        .map((col) => {
            const value = e1.util.escapeHtml(String(row[col.name] || ""));
            if (config.class === "code-search") {
                if (col.name === "remark") {
                    return `<div class="grid__remark">
                                <div class="grid__remark--title">
                                    ${value}
                                    ${row.remarkDetail ? `<button type="button" aria-label="정보" class="btn-icon btn--gray btn--sm">
                                    	<i class="icon icon-info icon--gray" aria-hidden="true"></i>
                                    </button>` : ""}
                                </div>`;
/*
                    return `<div class="grid__remark">
                                <div class="grid__remark--title">
                                    ${value}
                                    ${row.remarkDetail ? `<button type="button" aria-label="자세히보기" class="btn-icon btn--sm btn--circle btn--gray">
                                        <i class="icon icon-arrow icon--inverse" aria-hidden="true"></i>
                                    </button>` : ""}
                                </div>`;
                                */
                } else if (col.name === "remarkDetail") {
                    return `<div class="grid__remark--detail" style="display:none;">${value}</div></div>`;
                }
            }
            return `<div class="grid__${col.name}">${value}</div>`;
        })
        .join("");

    const encodedRow = encodeURIComponent(JSON.stringify(row));
    console.log("encodedRow1>>>",encodedRow);
    return `
        <div class="custom-grid__rows" role="button" tabindex="0" data-row="${encodedRow}">
            ${columnsHtml}
        </div>
    `;
};

const createHeaderHtml = (config) => {
    const headerHtml = config.columns.filter(col => !col.hidden).map((col) => {
        const value = e1.util.escapeHtml(String(col.header || ""));
        return `<div>${value}</div>`;
    }).join("");
    return headerHtml;
}

$(document).on("click", ".custom-grid__body .custom-grid__rows", function (e) {
    if ($(e.target).closest(".btn-icon").length) {
        return;
    }

    const encodedRow = $(this).attr("data-row");
    console.log("encodedRow>>>",encodedRow);
    const row = JSON.parse(decodeURIComponent(encodedRow));
    currentCallback?.(row);
    closeCommonSearch();
});

$(document).on("click", ".grid__remark .btn-icon", function (e) {
    e.preventDefault();
    e.stopPropagation();

    const $remark = $(this).closest(".grid__remark");
    const $detail = $remark.find(".grid__remark--detail");

    $detail.toggle();
    $(this).toggleClass("is-open", $detail.is(":visible"));
});

const openCommonSearch = ({ type, initValue, callback }) => {
    currentType = type;
    currentCallback = callback;

    const config = searchConfig[type];
    $("#commonSearchTitle").text(config.title);
    
    const searchableHeaders = config.columns.filter(col => col.search).map(col => col.header);
    if (!searchableHeaders.length) return "";
    $("#commonSearchKeyword").attr("placeholder", searchableHeaders.join(" 또는 "));
    $("#commonSearchKeyword").val(initValue);

    $(".search-panel").attr("class", "search-panel " + config.class);

    layerPopup("commonSearchModal");
    initCommonGrid(type);
};

const searchCommon = () => {
    const config = searchConfig[currentType];
    const keyword = $("#commonSearchKeyword").val().trim().toLowerCase();

    const searchableColumns = config.columns.filter((col) => col.search !== false);
    const filtered = keyword
        ? gridData.filter((row) =>
              searchableColumns.some((col) =>
                  String(row[col.name] || "").toLowerCase().includes(keyword)
        )) : gridData;
        
    const rowHtml = filtered.map((row) => createRowHtml(row, config)).join("");
    $("#commonGrid").html(rowHtml ? rowHtml : '<div class="no-data">검색 결과가 없습니다.</div>');
};

const refreshCommon = () => {
    $("#commonSearchKeyword").val("");
    searchCommon();
}

const closeCommonSearch = () => {
    layerPopupClose("commonSearchModal");
};

//Tree 구조 SelectBox
const openCommonTreeSelectBox = async (el, options) => {
    const container = el;
    
    const server = options.server;
    
    if (!server) return;
    
	server.param.isToastGrid = true;
    server.param.lang = "ko";
    
	const treeData = await getTreeData(server.url, server.param);
	
	new treeSelect(container, treeData, options);
};

const getTreeData = (url, data) => {
    return new Promise((resolve, reject) => {
        ajax(
            {
                url: window.apiUrl(url),
                method: "POST",
                data: data
            },
            (result) => {
                const treeData = result?.data || [];
                resolve(treeData);
            },
            (err) => reject(err)
        );
    });
};