// 공통 ajax 처리 (emplList.js 에 ex 참고)

$(document).ready(() => {
  $("input").attr("spellcheck", "false");
  $("p").attr("spellcheck", "false");
  $("textarea").attr("spellcheck", "false");
});

// 공통 코드 리스트 불러오기 ajax
const fnCommonCdAjax = (param, callback) => {
  ajax(
    {
      url: "/api/unit/if-zzz-comm-001",
      method: "POST",
      data: { param },
    },
    (result) => {
      return callback(result);
    },
  );
};

// 공통 코드 리스트 불러오기 ajax
const getComboData = (param, callback) => {
  ajax(
    {
      url: "/api/unit/if-zzz-comm-001",
      method: "POST",
      data: param,
    },
    (result) => {
      callback(result.data);
    },
  );
};

const mkCommCombobox = ({ sysId, code, id }) => {
  const param = { sysId: sysId, supiComCd: code };
  getComboData(param, (data) => {
    mkSelectList(data, id, "comCdNm", "comCd");
  });
};

const mkCommComboboxMulti = (targets) => {
  const codes = [...new Set(targets.map((t) => t.code))];
  const param = { supiComCd: codes };

  getComboData(param, (rows) => {
    const byCode = rows.reduce((acc, r) => {
      const key = r.supiComCd;
      (acc[key] ||= []).push(r);
      return acc;
    }, {});

    targets.forEach(({ code, id }) => {
      const data = byCode[code] || [];
      mkSelectList(data, id, "comCdNm", "comCd");
    });
  });
};

const comCodeMap = {};

function loadComCodes(codes) {
  getComboData(
    { supiComCd: Array.isArray(codes) ? codes : [codes] },
    (data) => {
      (data || []).forEach((row) => {
        const group = row.supiComCd;
        if (!comCodeMap[group]) comCodeMap[group] = {};
        comCodeMap[group][row.comCd] = row.comCdNm;
      });
      Object.values(toast.draw.table.index).forEach((g) =>
        g?.refreshLayout?.(),
      );
    },
  );
}

function ComCodeFormatter(supiComCd) {
  const fn = (data) => comCodeMap[supiComCd]?.[data.value] || data.value;
  fn.valueMap = () => comCodeMap[supiComCd] || {};
  return fn;
}

const mkSelectList = (data, sId, nm, val) => {
  let selectStr = "";
  $.each(data, function (index, value) {
    if (value.useYn == "Y") {
      selectStr +=
        "<option value=" + value[val] + ">" + value[nm] + "</option>";
    }
  });
  $("#" + sId).append(selectStr);
};

const mkSysCombobox = async (id) => {
  ajax(
    {
      url: "/api/unit/if-zzz-comm-002",
      method: "POST",
      data: {},
    },
    (result) => {
      mkSelectList(result.data, id, "sysNm", "sysId");
      return result.data;
    },
  );
};

const fnExcelDownload = (url, data) => {
  if (url == undefined) {
    return;
  }
  //로딩 이미지 표출
  $("#wrap-loading").show();

  data = JSON.stringify(data);

  var request = new XMLHttpRequest();
  //XML 요청
  request.open("POST", url, true);
  //헤더 설정
  request.setRequestHeader("Content-Type", "application/json; charset=UTF-8");
  //타입: blob
  request.responseType = "blob";

  request.onload = function (e) {
    //파일 이름 정의
    var filename = "";
    var disposition = request.getResponseHeader("Content-Disposition");

    var decodeRfc2047 = function (val) {
      // =?UTF-8?Q?...?= 처리
      if (!val) return val;
      var m = val.match(/^=\?([^?]+)\?([bqBQ])\?(.+)\?=$/);
      if (!m) return val;
      var enc = m[1].toLowerCase();
      var type = m[2].toUpperCase();
      var text = m[3];
      if (type === "Q") {
        text = text.replace(/_/g, " ");
        text = text.replace(/=([0-9A-Fa-f]{2})/g, function (_, hex) {
          return String.fromCharCode(parseInt(hex, 16));
        });
      } else if (type === "B") {
        try {
          text = atob(text);
        } catch (e) {
          /* ignore */
        }
      }
      try {
        return decodeURIComponent(escape(text));
      } catch (e) {
        return text;
      }
    };

    if (disposition && disposition.indexOf("attachment") !== -1) {
      // RFC5987 filename*
      var fnameStar = disposition.match(/filename\*\s*=\s*([^;]+)/i);
      if (fnameStar && fnameStar[1]) {
        var v = fnameStar[1].trim().replace(/^UTF-8''/i, "");
        filename = decodeURIComponent(v.replace(/['"]/g, ""));
      } else {
        var filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
        var matches = filenameRegex.exec(disposition);
        if (matches != null && matches[1]) {
          var raw = matches[1].replace(/['"]/g, "");
          filename = decodeRfc2047(raw);
        }
      }
    }
    //요청이 정상 처리 됐을 경우
    if (this.status === 200) {
      var normalizedName = String(filename || "download").trim();
      var extIndex = normalizedName.lastIndexOf(".");
      var baseName =
        extIndex > 0 ? normalizedName.substring(0, extIndex) : normalizedName;
      var ext = extIndex > 0 ? normalizedName.substring(extIndex) : "";
      var now = new Date();
      var ymd =
        String(now.getFullYear()) +
        String(now.getMonth() + 1).padStart(2, "0") +
        String(now.getDate()).padStart(2, "0");
      var userNm = String(localStorage.getItem("userNm") || "").trim();
      var safeUserNm = userNm.replace(/[\\/:*?"<>|]/g, "");
      if (!safeUserNm) safeUserNm = "user";
      var finalFilename = `${baseName}_${ymd}_${safeUserNm}${ext}`;
      var blob = this.response;
      //파일을 로컬에 저장
      if (window.navigator.msSaveOrOpenBlob) {
        window.navigator.msSaveBlob(blob, finalFilename);
      } else {
        //파일 다운할 수 있는 a태그 생성 및 저장 및 a태그 삭제
        var downloadLink = window.document.createElement("a");
        var contentTypeHeader = request.getResponseHeader("Content-Type");
        downloadLink.href = window.URL.createObjectURL(
          new Blob([blob], { type: contentTypeHeader }),
        );
        downloadLink.download = finalFilename;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }
    }
    $("#wrap-loading").hide();
  };

  request.onerror = function () {
    $("#wrap-loading").hide();
  };

  request.send(data);
};

/*combo comCd 셋팅 함수 */
const comboComCdInfo = (data, id) => {
  let selectStr = "";
  $.each(data, function (index, value) {
    selectStr +=
      "<option value=" + value.comCd + ">" + value.comCdNm + "</option>";
  });
  $("#" + id).append(selectStr);
};

// 다국어 리스트 불러오기 ajax
const fnLangCdAjax = (param, callback) => {
  jQuery.ajaxSettings.traditional = true;
  $.ajax({
    type: "POST",
    data: { langCdList: param },
    dataType: "JSON",
    url: "/langCdList",
    async: false,
    success: function (data, status, xr) {
      return callback(data);
    },
    error: function (status, msg) {
      console.log("상태값 : " + status + " http 에러 : " + msg);
    },
  });
};

// 다국어 리스트 불러오기 ajax
const fnI18nAjax = (callback) => {
  jQuery.ajaxSettings.traditional = true;
  $.ajax({
    type: "GET",
    data: {},
    dataType: "JSON",
    url: "/lang/getLangTrans",
    async: false,
    success: function (data, status, xr) {
      return callback(data);
    },
    error: function (status, msg) {
      console.log("상태값 : " + status + " http 에러 : " + msg);
    },
  });
};

/* 다국어 msg 처리 */
const langCdMsg = (msgCd) => {
  let resMsg = "";
  resLangCd.forEach((mlgMsgB) => {
    if (mlgMsgB.mlgObjId === msgCd) {
      resMsg = mlgMsgB.mlgObjNm;
    }
  });
  return resMsg;
};

/*페이지 이동 메뉴 변경 */
const menuStyle = (menuName) => {
  var row = $("#" + menuName + "_a")
    .parents("div")
    .attr("id");
  $("#" + row + "_b").removeClass("collapsed");
  $("#" + row + "_b").addClass("on");
  $("#" + row).addClass("show");
  $("#" + menuName + "_a").addClass("on");
};

/*
    유저 정보 조회
        data.empId: id
        data.empNm: 이름
        data.empNmAlias: 별칭
        data.empPassword: 패스워드
        data.empEmail: 이메일
        data.userRole: role
*/
const userInfo = (callback) => {
  $.ajax({
    url: "/user/info",
    type: "post",
    async: false,
    success: function (data) {
      return callback(data);
    },
    error: function (status, error, request) {
      console.log(
        "상태: " + status + "에러코드: " + error + "요청: " + request,
      );
    },
  });
};

/* 버튼 퀀한 조회 함수 (메뉴id , 콜백) */
const btnAuthInfo = (param, callback) => {
  $.ajax({
    url: "/menuBtnAuth",
    type: "post",
    data: { menuId: param },
    async: false,
    success: function (data) {
      var keys = Object.keys(data);
      for (let i = 0; i < keys.length; i++) {
        const btnAll = document.querySelectorAll("[data-btn]");

        btnAll.forEach((b) => {
          if (b.dataset.btn == keys[i]) {
            if (data[keys[i]] == "N") {
              b.style.display = "none";
            }
          }
        });
      }
      return callback(data);
    },
    error: function (status, error, request) {
      console.log(
        "상태: " + status + "에러코드: " + error + "요청: " + request,
      );
    },
  });
};

/* toast ui 엑셀 그리드 함수  */
const getMergeRelationship = (complexColumnHeaderData) => {
  var merges = [];
  var numOfRow = complexColumnHeaderData.length;
  var numOfColumn = complexColumnHeaderData[0].length;
  complexColumnHeaderData.forEach(function (row, rowIndex) {
    row.forEach(function (currentName, colIndex) {
      if (currentName) {
        var merge = {
          s: { r: rowIndex, c: colIndex },
          e: { r: rowIndex, c: colIndex },
        };
        var mergeRowNum = void 0,
          mergeColNum = void 0;
        for (
          mergeRowNum = rowIndex + 1;
          mergeRowNum < numOfRow;
          mergeRowNum += 1
        ) {
          if (complexColumnHeaderData[mergeRowNum][colIndex] === currentName) {
            complexColumnHeaderData[mergeRowNum][colIndex] = "";
            merge.e.r += 1;
          } else {
            break;
          }
        }
        for (
          mergeColNum = colIndex + 1;
          mergeColNum < numOfColumn;
          mergeColNum += 1
        ) {
          if (
            complexColumnHeaderData[mergeRowNum - 1][mergeColNum] ===
            currentName
          ) {
            complexColumnHeaderData[mergeRowNum - 1][mergeColNum] = "";
            merge.e.c += 1;
          } else {
            break;
          }
        }
        complexColumnHeaderData[rowIndex][colIndex] = "";
        if (merge.s.r !== merge.e.r || merge.s.c !== merge.e.c) {
          merges.push(merge);
        }
      }
    });
  });
  return merges;
};

const excelInitStat = (url, data) => {
  if (url == undefined) {
    return;
  }
  //로딩 이미지 표출
  $("#wrap-loading").show();

  data = JSON.stringify(data);

  var request = new XMLHttpRequest();
  //XML 요청
  request.open("POST", url, true);
  //헤더 설정
  request.setRequestHeader("Content-Type", "application/json; charset=UTF-8");
  //타입: blob
  request.responseType = "blob";

  request.onload = function (e) {
    //파일 이름 정의
    var filename = "";
    var disposition = request.getResponseHeader("Content-Disposition");

    if (disposition && disposition.indexOf("attachment") !== -1) {
      var filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
      var matches = filenameRegex.exec(disposition);
      if (matches != null && matches[1])
        filename = decodeURI(matches[1].replace(/['"]/g, ""));
    }
    //요청이 정상 처리 됐을 경우
    if (this.status === 200) {
      var blob = this.response;
      //파일을 로컬에 저장
      if (window.navigator.msSaveOrOpenBlob) {
        window.navigator.msSaveBlob(blob, filename);
      } else {
        //파일 다운할 수 있는 a태그 생성 및 저장 및 a태그 삭제
        var downloadLink = window.document.createElement("a");
        var contentTypeHeader = request.getResponseHeader("Content-Type");
        downloadLink.href = window.URL.createObjectURL(
          new Blob([blob], { type: contentTypeHeader }),
        );
        downloadLink.download = filename;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }
    }
    //로딩 이미지 숨김
    $("#wrap-loading").hide();
  };

  request.send(data);
};

const logout = () => {
  ajax(
    {
      url: "/logout",
      method: "post",
      data: {},
    },
    () => {
      window.location.href = "/login";
    },
  );
};

/**
 * 메뉴 이동 및 제목 변경 함수
 * @param {string} url - 이동할 주소
 * @param {string} title - (옵션) 변경할 메뉴 제목
 */
/**
 * [공통] 메뉴 이동 및 에러 처리 함수
 * 기능:
 * 1. 내부/외부 URL 자동 판별
 * 2. 외부 서버가 죽었을 때(Connection Refused) 에러 페이지 처리
 * 3. 내부 서버 에러(404, 401) 처리
 */

const loadMenu = async (url, title) => {
  const frame = document.getElementById("workFrame");
  const titleArea = document.getElementById("breadcrumb");

  if (titleArea && title) titleArea.innerText = title;
  if (!frame) return;

  // URL 유효성 검사
  if (!url || url === "#" || url === "null" || url.trim() === "") {
    const msg = encodeURIComponent("준비 중이거나 연결된 페이지가 없습니다.");
    frame.src = "/error/view?code=404&msg=" + msg;
    return;
  }

  try {
    const target = new URL(url, window.location.href);
    const isCrossOrigin = target.origin !== window.location.origin;

    if (isCrossOrigin) {
      frame.src = target.toString();
      return;
    }
    // same-origin 대상만 fetch(HEAD)로 상태 확인 후 iframe 이동
    const response = await fetch(target.toString(), { method: "HEAD" });

    if (response.ok) {
      // 200 OK -> 정상 이동
      frame.src = url;
    } else {
      // 에러 상태 코드 처리
      let msg = "";
      let code = response.status;

      if (code === 404) {
        msg = "요청하신 페이지를 찾을 수 없습니다.";
      } else if (code === 401) {
        // 401은 "로그인 필요"이므로 에러 페이지가 아니라
        // 해당 시스템의 로그인 화면(혹은 원래 URL)으로 보내서 로그인을 유도해야 함
        console.warn("세션 만료(401) -> 해당 페이지로 이동하여 로그인 유도");
        frame.src = url;
        return;
      } else if (code === 403) {
        msg = "해당 메뉴에 대한 접근 권한이 없습니다.";
      } else {
        msg = "페이지 로드 중 오류가 발생했습니다.";
      }

      // 401이 아닌 진짜 에러들만 에러 페이지로 보냄
      frame.src = `/error/view?code=${code}&msg=${encodeURIComponent(msg)}`;
    }
  } catch (error) {
    // 여기가 진짜 "서버 다운" (Network Error) 입니다.
    console.error("서버 연결 실패:", error);

    // 9003번 서버가 꺼져있으면 여기서 잡힙니다.
    const msg = encodeURIComponent(
      "대상 시스템에 연결할 수 없습니다. (서버 중지됨)",
    );
    frame.src = "/error/view?code=500&msg=" + msg;
  }
};

let authObj;
const hasAuthType = (authType, auth = authObj || {}) => {
  if (!authType) return false;
  if (authType === "sel") return auth.selAuthYn === "Y";
  if (authType === "mod") return auth.mdfyAuthYn === "Y";
  if (authType === "del") return auth.delAuthYn === "Y";
  if (authType === "add") return auth.addAuthYn === "Y";
  if (authType === "excelup") return auth.exclUpAuthYn === "Y";
  if (authType === "exceldn") return auth.exclDownAuthYn === "Y";
  if (authType === "fileup") return auth.upldAuthYn === "Y";
  if (authType === "filedn") return auth.downAuthYn === "Y";
  if (authType === "btnAdmin") return auth.role_cd === "Z_ROLE_999";
  return false;
};

window.hasAuthType = (authType) => hasAuthType(authType, authObj || {});

const applyBtnAuth = (sysId, menuCd) => {
  ajax(
    {
      url: "/api/auth/if-zzz-auth-001",
      method: "POST",
      data: { sysId: sysId, menuCd: menuCd },
      async: false, // 권한 체크는 화면 렌더링 전에 끝나는 것이 좋으므로 동기식 권장
    },
    function (res) {
      const auth = res.data || {};

      console.log("버튼 권한 :: ", JSON.stringify(auth));
      authObj = auth;

      $("[data-auth]").each(function () {
        const authType = $(this).data("auth"); // 예: 'add', 'del' 버튼 들
        const hasAuth = hasAuthType(authType, auth);

        // 권한이 없으면 요소 숨김 (또는 $(this).prop('disabled', true); 사용)
        if (!hasAuth) {
          $(this).hide();
        }
      });
    },
  );
};

const getBtnAuthStorageKey = () => `btnAuthCtx:${window.location.pathname}`;

const loadBtnAuthParamsCache = () => {
  try {
    const raw = sessionStorage.getItem(getBtnAuthStorageKey());
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch (e) {
    return {};
  }
};

const saveBtnAuthParamsCache = (sysId, menuCd) => {
  if (!sysId || !menuCd) return;

  try {
    sessionStorage.setItem(
      getBtnAuthStorageKey(),
      JSON.stringify({
        sysId,
        menuCd,
      }),
    );
  } catch (e) {
    // sessionStorage 비활성화 환경에서는 무시
  }
};

const getBtnAuthParamsFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  const cached = loadBtnAuthParamsCache();

  const sysId =
    params.get("sysId") ||
    document.getElementById("sysId")?.value ||
    document.querySelector("[name='sysId']")?.value ||
    window.sysId ||
    cached.sysId ||
    "";

  const menuCd =
    params.get("menuCd") ||
    document.getElementById("menuCd")?.value ||
    document.querySelector("[name='menuCd']")?.value ||
    window.menuCd ||
    cached.menuCd ||
    "";

  saveBtnAuthParamsCache(sysId, menuCd);

  return { sysId, menuCd };
};

const runApplyBtnAuthFromUrl = () => {
  if (typeof applyBtnAuth !== "function") return;
  if (!document.querySelector("[data-auth]")) return;

  const { sysId, menuCd } = getBtnAuthParamsFromUrl();
  if (!sysId || !menuCd) return;

  applyBtnAuth(sysId, menuCd);
};

const applyBtnAuthFromUrl = () => {
  const dispatch = () =>
    document.dispatchEvent(new CustomEvent("btnAuth:ready"));

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", dispatch, { once: true });
    return;
  }

  dispatch();
};

document.addEventListener("btnAuth:ready", runApplyBtnAuthFromUrl);

window.setParentModalOpenState = (isOpen) => {
  const parentWin = window.parent;
  if (parentWin === window) return;

  const open = !!isOpen;

  try {
    const wrap = parentWin.document.querySelector(".wrap");
    if (wrap) {
      wrap.classList.toggle("is-modal-open", open);
      return;
    }
  } catch {}

  parentWin.postMessage(
    {
      type: "E1RND_MODAL_OPEN_STATE",
      isOpen: open,
    },
    "*",
  );
};

const isTrustedModalMessageOrigin = (origin) => {
  if (!origin) return false;

  try {
    const messageUrl = new URL(origin);
    return (
      messageUrl.protocol === window.location.protocol &&
      messageUrl.hostname === window.location.hostname
    );
  } catch {
    return false;
  }
};

if (!window.__e1rndModalOpenStateMessageBound) {
  window.__e1rndModalOpenStateMessageBound = true;

  window.addEventListener("message", (event) => {
    const data = event?.data;
    if (!data || data.type !== "E1RND_MODAL_OPEN_STATE") return;
    if (!isTrustedModalMessageOrigin(event.origin)) return;

    const wrap = document.querySelector(".wrap");
    if (!wrap) return;

    wrap.classList.toggle("is-modal-open", data.isOpen === true);
  });
}
