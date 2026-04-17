// 사용 예시
// <div class="layer-wrap" id="subMenuSave" style="display: none;">
//
// 1) 팝업 열기
// layerPopup("subMenuSave");
//
// 2) 팝업 닫기 (닫은 뒤 초기화 콜백)
// layerPopupClose("save", resetEmplPopup);
// layerPopupClose("save");
//
// 3) 닫기 버튼에 연결
// <button type="button" onclick="layerPopupClose('save', resetEmplPopup)">닫기</button>

/*
모바일 체크용 함수
*/
function isMobileLayout() {
  return $(".wrap").hasClass("responsive-mobile");
}

const layerPopZindexGap = 10;
const blockDimZindexGap = 5;

function applyPopupCenter($target, popW, popH) {
  $target.css({
    left: ($(window).width() - popW) / 2,
    top: ($(window).height() - popH) / 2,
  });
}

function getWrapElement() {
  try {
    if (window.parent && window.parent !== window && window.parent.document) {
      const parentWrap = window.parent.document.querySelector(".wrap");
      if (parentWrap) return parentWrap;
    }
  } catch (e) {
    // cross-origin: fall back to current document
  }

  return document.querySelector(".wrap");
}

function layerPopup(el, zindex) {
  const $target = $("#" + el);
  if ($target.length === 0) return;

  const wasHidden = $target.is(":hidden");
  if (wasHidden) $target.css({ visibility: "hidden", display: "block" });

  let popW = $target.outerWidth();
  let popH = $target.outerHeight();

  if (wasHidden) $target.css({ display: "none", visibility: "" });
  
  /*window.parent.document.querySelector('.wrap').classList.add('is-modal-open');*/
  const dom = getWrapElement();
  if (dom && !dom.classList.contains("responsive-mobile")) {
    applyPopupCenter($target, popW, popH);
  }

  window.addEventListener("resize", () => {
    if (!dom) return;
    const domWidth = dom.clientWidth;
    popW = $target.outerWidth();

    if (domWidth > 768) {
      applyPopupCenter($target, popW, popH);
    }
  });
	
	

  // 가운데 정렬
  $target.css({
    left: ($(window).width() - popW) / 2,
    top: ($(window).height() - popH) / 2,
  });

  let maxPopZindex = 10000;

  $.each($(".layer-wrap"), (idx, elObj) => {
    if ($(elObj).is(":visible") && $(elObj).attr("id") != el) {
      let zi = Number($(elObj).css("z-index")) || 0;
      if (zi > maxPopZindex) maxPopZindex = zi;
    }
  });

  maxPopZindex += layerPopZindexGap;

  if (typeof zindex === "number") {
    $target.css("z-index", zindex);
    maxPopZindex = zindex;
  } else {
    $target.css("z-index", maxPopZindex);
  }

  if ($(".dim").length == 0) {
    let overlayBg = $('<div id="mainDim" class="dim"></div>');
    overlayBg.css("z-index", maxPopZindex - blockDimZindexGap);
    overlayBg.appendTo("body");
  } else {
    $(".dim").css("z-index", maxPopZindex - blockDimZindexGap);
  }

  $target.fadeIn(50);

  // 드래그 적용
  setModalContentMove(el);
}

function layerPopupClose(el, onClose) {
  const $target = $("#" + el);
  if ($target.length === 0) return;

  $target.fadeOut(50, () => {
    if (typeof onClose === "function") onClose();
    if ($(".layer-wrap:visible").length === 0) {
      $(".dim").remove();
    }
  });
}

/**
 * 레이어팝업 드래그 이동 설정 (LAYERPOP 전용)
 * - jQuery UI(draggable) 필요
 * @param {string} targetId 팝업 id
 */
function setModalContentMove(targetId) {

  if (isMobileLayout()) return; // 모바일 대응
  if (typeof $.fn.draggable !== "function") return;

  const $root = $("#" + targetId);
  if ($root.length === 0) return;

  const handleSelector = ".layer__header";
  const $dragTarget = $root;

  if ($dragTarget.find(handleSelector).length === 0) return;

  $dragTarget.off(".modalMove");

  // draggable 적용
  $dragTarget.draggable({
    handle: handleSelector,
    cancel: "table, input, textarea, select, option, button, a",
    containment: "window",
    scroll: false,
  });

  function updateCursor(e) {
    const isHeader = $(e.target).closest(handleSelector, $dragTarget).length > 0;
    $dragTarget.css({ cursor: isHeader ? "move" : "" });
  }

  $dragTarget.on("mouseover.modalMove", updateCursor);
  $dragTarget.on("mousedown.modalMove", updateCursor);
  $dragTarget.on("mouseup.modalMove", updateCursor);
}
