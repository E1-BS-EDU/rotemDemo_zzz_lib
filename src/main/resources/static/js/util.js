
// 1. e1 객체가 없으면 만들고, 있으면 기존 것을 씁니다.
var e1 = e1 || {}; 

// 2. e1 안에 util 객체가 없으면 만듭니다.
e1.util = e1.util || {};
/**
 *  
 */
e1.util.isNotEmpty = function(_str) {
	let obj = String(_str);
	return !(obj == null || obj == undefined || obj == 'null' || obj == 'undefined' || obj == '' || obj.length == undefined || obj.length == 'undefined' || (_str.constructor === Object && Object.keys(_str).length === 0));
};

e1.util.isEmpty = function(_str) {
	return !e1.util.isNotEmpty(_str);
};

e1.util.escapeHtml = function(text) {
	return String(text ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
};
