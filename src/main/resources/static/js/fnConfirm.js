fnConfirm = (msg, confirmCallback, cancelCallback) => {
  E1.I18n.init();  //언어모듈 로드
  
  const handleConfirm = function () {
    if (confirmCallback) {
      confirmCallback();
    }
  };

  const handleCancel = function () {
    if (cancelCallback) {
      cancelCallback();
    }
  };

  const replaceMsg = msg.replace(/\n/g, "<br>");
  const message = `
    <div class="modal" id="popupContainer">
        <div class="modal__container">
			<div class="modal__content">
            	<p id="modalText" class="modal-title">${replaceMsg}</p>
			</div>
            <div class="modal__btns">
                <button id="cancelButton" class="btn btn--contained btn--gray" data-lang="ZZZB000009"><!-- 취소 --></button>
				<button id="confirmButton" class="btn btn--contained btn--primary" data-lang="ZZZB000010"><!-- 확인 --></button>
            </div>
        </div>
    </div>
    `;

  const container = $(message);
  container.on("click", "#confirmButton", function () {
    handleConfirm();
    container.remove();
    window.setParentModalOpenState(false);
  });
  container.on("click", "#cancelButton", function () {
    handleCancel();
    container.remove();
    window.setParentModalOpenState(false);
  });
  $("body").append(container);
  window.setParentModalOpenState(true);

  setTimeout(function () {
    $("#confirmButton").focus();
  }, 500);
};
