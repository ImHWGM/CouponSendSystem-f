document.addEventListener("DOMContentLoaded", () => {
  // 기업명 랜더링
  const select = document.getElementById("selectCorpCode");

  fetch("/idx/index-info")
    .then(response => {
      if (!response.ok) throw new Error(data.msg || 'Unknown error');
      return response.json();
    })
    .then(data => {
      const companyList = data.companyList;
      select.innerHTML = "";
    
      const defaultOption = document.createElement("option");
      defaultOption.value = "";
      defaultOption.textContent = "선택";
      defaultOption.disabled = true;
      defaultOption.selected = true;
      select.appendChild(defaultOption);
      
      companyList.forEach(item => {
        const option = document.createElement("option");
        option.value = item.corpCode;
        option.textContent = item.companyName;
        select.appendChild(option);
      });
    })
    .catch(error => {
      alert(error.message);
    });
    
    // 로그인 페이지 이동
    const handleClick = (type) => {
      const corpCode = select.value;
      if (!corpCode) {
        alert("기업명을 선택하세요.");
        return;
      }
    
      location.href = `/idx/${encodeURIComponent(corpCode)}/${encodeURIComponent(type)}`;
    };
    
    // 이벤트 리스너 등록
    document.getElementById("goUser").addEventListener("click", (e) => {
      e.preventDefault();
      handleClick("user");
    });
    
    document.getElementById("goAdmin").addEventListener("click", (e) => {
      e.preventDefault();
      handleClick("admin");
    });

});
