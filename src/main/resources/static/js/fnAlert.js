fnAlert = (msg, callback) => {
  E1.I18n.init();  //언어모듈 로드
  const replaceMsg = msg.replace(/\n/g, "<br>");
  const message = `
      <div class="modal" id="alertPopupContainer">
        <div class="modal__container">
          <div class="modal__content">
		  	<p id="alertPopupText" class="modal-title">${replaceMsg}</p>
		  </div>
          <div class="modal__btns">
            <button id="alertButton" class="btn btn--contained btn--primary" data-lang="ZZZB000010"><!-- 확인 --></button>
          </div>
        </div>
      </div>
    `;

  const container = $(message);
  container.on("click", function (e) {
    if (e.target === this) {
      container.remove();
      window.setParentModalOpenState(false);
    }
  });
  container.on("click", ".modal__container", function (e) {
    e.stopPropagation();
  });
  container.on("click", "#alertButton", function () {
    if (callback) callback();
    container.remove();
    window.setParentModalOpenState(false);
  });
  $("body").append(container);
  window.setParentModalOpenState(true);

  setTimeout(function () {
    $("#alertButton").focus();
  }, 500);
};

fnAlert.success = (msg, callback) => {
  E1.I18n.init();  //언어모듈 로드
  const replaceMsg = msg.replace(/\n/g, "<br>");
  const message = `
      <div class="modal" id="alertPopupContainer">
        <div class="modal__container">
          <p id="alertPopupText" class="modal-title">성공</p>
          <p id="alertPopupText" class="modal-title">${replaceMsg}</p>
          <div>
            <button id="alertButton" class="success_btn" data-lang="ZZZB000010"><!-- 확인 --></button>
          </div>
        </div>
      </div>
    `;

  const container = $(message);
  container.on("click", function (e) {
    if (e.target === this) {
      if (callback) callback();
      container.remove();
      window.setParentModalOpenState(false);
    }
  });
  container.on("click", ".modal__container", function (e) {
    e.stopPropagation();
  });
  container.on("click", "#alertButton", function () {
    if (callback) callback();
    container.remove();
    window.setParentModalOpenState(false);
  });
  $("body").append(container);
  window.setParentModalOpenState(true);

  setTimeout(function () {
    $("#alertButton").focus();
  }, 500);
};

fnAlert.warning = (msg, callback) => {
  E1.I18n.init();  //언어모듈 로드
  const replaceMsg = msg.replace(/\n/g, "<br>");
  const message = `
      <div class="modal" id="alertPopupContainer">
        <div class="modal__container">
          <p id="alertPopupText" class="modal-title">경고</p>
          <p id="alertPopupText" class="modal-title">${replaceMsg}</p>
          <div>
            <button id="alertButton" class="success_btn" data-lang="ZZZB000010"><!-- 확인 --></button>
          </div>
        </div>
      </div>
    `;

  const container = $(message);
  container.on("click", function (e) {
    if (e.target === this) {
      if (callback) callback();
      container.remove();
      window.setParentModalOpenState(false);
    }
  });
  container.on("click", ".modal__container", function (e) {
    e.stopPropagation();
  });
  container.on("click", "#alertButton", function () {
    if (callback) callback();
    container.remove();
    window.setParentModalOpenState(false);
  });
  $("body").append(container);
  window.setParentModalOpenState(true);

  setTimeout(function () {
    $("#alertButton").focus();
  }, 500);
};
