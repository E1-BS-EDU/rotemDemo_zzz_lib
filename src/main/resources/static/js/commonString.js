/*문자 길이 체크 함수 */  
const lenCheck = (input, len) => {
    return input.value.length < len;
}

// 전화번호
const FormatUtil = {
    /******************************************************
     * 전화번호 포맷 : XXX-XXXX-XXXX | 02-XXXX-XXXX
     * @param {string} str : 원 문자열
     ******************************************************/
    tel: function (str, mask = false) {
        let ret;
        if( isEmpty(str) ){
            return  "";
        }
        if(str.indexOf("*") > 0){
            return str;
        }

        str = getDigits(str);
        if(str.length == 8){
            ret = str.replace(/(\d{4})(\d{4})/, '$1-$2');
        }else{
            if(mask){
                ret = str.toString().replace(/(^02.{0}|^01.{1}|[0-9]{3})([0-9]+)([0-9]{4})/, "$1-****-$3");
            }else{
                ret = str.toString().replace(/(^02.{0}|^01.{1}|[0-9]{3})([0-9]+)([0-9]{4})/, "$1-$2-$3");
            }
        }
        return ret;
    },
    date: function(str){
		let ret = str.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
		return ret;
	},
	comma: function(str){
		let ret = str.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
		return ret;
	}
}

// 전화번호 spliter
function telSplit (str, isHp =  true){
	str = getDigits(str);
	let telArr = [];
	if(isHp){
		telArr[0] = str.substr(0,3);
		telArr[1] = str.substr(3,4);
		telArr[2] = str.substr(7,4);
	} else {
		if(str.length == 9) {
			telArr[0] = str.substr(0,2);
			telArr[1] = str.substr(2,3);
			telArr[2] = str.substr(5,4);
		} else if(str.legnth == 10){
			telArr[0] = str.substr(0,3);
			telArr[1] = str.substr(3,3);
			telArr[2] = str.substr(6,4);
		} else { 
			telArr[0] = str.substr(0,3);
			telArr[1] = str.substr(3,4);
			telArr[2] = str.substr(7,4);
		}
	}
	return telArr;
}

// 빈 값 체크
const isEmpty = (param) => {

	if (param == null || param === undefined) {
		return true;
	}
	if (param === "undefined" || param === "UNDEFINED" || param === "null" || param === "NULL" || param == 'none' || param.length == 0) {
		return true;
	}

	return false;
}

// 문자열에서 숫자만 추출 
const getDigits = (pStr) => {
	if (isEmpty(pStr)) {
		return '';
	}
	return pStr.replaceAll(/[^0-9]/g, '');
}

//이메일 형식 체크(뒷자리에 . 이 존재하는지)
const checkEmail = (email) => {
	var dotRegex = /\./;
	if(dotRegex.test(email)){
		return true;
	}
	return false;
}

//한글 체크
const checkKor = (text) => {
	var korRegex = /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/;
	return korRegex.test(text);
}

//숫자 체크(콤마포함)
const checkNumOrComma = (text) => {
	var numRegex = /^[\d,]*$/; // 숫자와 쉼표만으로 구성된 문자열 패턴
	if(numRegex.test(text)){
		return true;
	} else {
		return false;
	}
}

//숫자 체크(온점포함)
const checkNumOrDot = (text) => {
	var numRegex = /^[0-9.]+$/;
	if(numRegex.test(text)){
		return true;
	} else {
		return false;
	}
}

//날짜 유효성 체크 (윤달 포함)
function checkDate(vDate) {
	var vValue = vDate;
	var vValue_Num = vValue.replace(/[^0-9]/g, ""); //숫자를 제외한 나머지는 예외처리 합니다.

    //_fnToNull 함수는 아래 따로 적어두겠습니다.
	if (_fnToNull(vValue_Num) == "") {
//		alertPopUp("날짜를 입력 해 주세요.");
		return true;
	}

	//8자리가 아닌 경우 false
	if (vValue_Num.length != 8) {
//	    alertPopUp("날짜를 2020-01-01 형식으로 입력 해 주세요.");
		return true;
	}

    //8자리의 yyyymmdd를 원본 , 4자리 , 2자리 , 2자리로 변경해 주기 위한 패턴생성을 합니다.
	var rxDatePattern = /^(\d{4})(\d{1,2})(\d{1,2})$/;
	var dtArray = vValue_Num.match(rxDatePattern);

	if (dtArray == null) {
		return true;
	}

	//0번째는 원본 , 1번째는 yyyy(년) , 2번재는 mm(월) , 3번재는 dd(일) 입니다.
	dtYear = dtArray[1];
	dtMonth = dtArray[2];
	dtDay = dtArray[3];

	//yyyymmdd 체크
	if (dtMonth < 1 || dtMonth > 12) {
//		alertPopUp("존재하지 않은 월을 입력하셨습니다. 다시 한번 확인 해주세요");
		return true;
	}
	else if (dtDay < 1 || dtDay > 31) {
//		alertPopUp("존재하지 않은 일을 입력하셨습니다. 다시 한번 확인 해주세요");
		return true;
	}
	else if ((dtMonth == 4 || dtMonth == 6 || dtMonth == 9 || dtMonth == 11) && dtDay == 31) {
//		alertPopUp("존재하지 않은 일을 입력하셨습니다. 다시 한번 확인 해주세요");
		return true;
	}
	else if (dtMonth == 2) {
		var isleap = (dtYear % 4 == 0 && (dtYear % 100 != 0 || dtYear % 400 == 0));
		if (dtDay > 29 || (dtDay == 29 && !isleap)) {
//			alertPopUp("존재하지 않은 일을 입력하셨습니다. 다시 한번 확인 해주세요");
			return true;
		}
	}

	return false;
}

//Null 값 ""
function _fnToNull(data) {
    // undifined나 null을 null string으로 변환하는 함수.
    if (String(data) == 'undefined' || String(data) == 'null') {
        return ''
    } else {
        return data
    }
}

//숫자에 콤마 추가 함수
const numComma = (number) => {
	if(number != null){
		var numStr = number.toString();
		let commaIndex = numStr.length - 3;
		while (commaIndex > 0) {
			numStr = numStr.slice(0, commaIndex) + ',' + numStr.slice(commaIndex);
			commaIndex -= 3;
		}
		return numStr;
	}
}


//실수에 콤마 추가 함수
const floatComma = (number) => {
	return number.toString().replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ",");
}


/*날짜 비교 유효성 체크 */
const checkDateValidation = (start, end) =>{
	var start = new Date(start);
	var end = new Date(end);

	if(start > end){
		alertPopUp( langCdMsg("DNPA00329")); // 시작일이 종료일보다 큽니다.
		return false;
	}
	return true;
}


/*엑셀  blob */
const fnString2arrayBuffer = (s) => {
	let arrayBuffer = new ArrayBuffer(s.length);

	let view = new Uint8Array(arrayBuffer);
	for (var i = 0; i < s.length; i++) {
		view[i] = s.charCodeAt(i) & 0xFF;
	}
	return arrayBuffer;
}
//비밀번호 체크
const checkPassword = (password) => {
	const pattern = /^(?=.*[!@#$%^&*()_+{}\[\]:;<>,.?~\\/-])(?=.*[0-9])(?=.*[a-z]).*$/
	return pattern.test(password);
}

const getDigitsSafe = (pStr) => {
  if (typeof pStr !== 'string' || pStr.trim() === '') {
    return 0;
  }
  return pStr.replaceAll(/[^0-9]/g, '');
}

