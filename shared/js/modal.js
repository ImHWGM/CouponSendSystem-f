function loadScripts(scripts, callback) {
    let loadedCount = 0;

    scripts.forEach((src) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => {
            loadedCount++;
            if (loadedCount === scripts.length) {
                callback();
            }
        };
        script.onerror = () => console.error(`Failed to load script: ${src}`);
        document.body.appendChild(script);
    });
}

function initializeModal() {

    function sucModal(mId, ttl, par) {

        const existingModal = document.getElementById(mId);
        if (existingModal) {
          existingModal.remove();
        }

        const mdEl = document.createElement('div');
        mdEl.id = mId;
        mdEl.className = 'modal fade';
        mdEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered" role="document">
            <div class="modal-content tx-size-sm">
                <div class="modal-body tx-center pd-y-20 pd-x-20">
                <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">×</span>
                </button>
                <svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#0866C6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mg-y-10">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                <h4 id="sucTtl" class="tx-primary tx-semibold mg-b-10">${ttl}</h4>
                </div>
            </div>
        </div>
        `;

        const mdBd = mdEl.querySelector('.modal-body');

        if(par&&par.length>0){
            par.forEach((txt,idx) => {
                const p = document.createElement('p');
                p.textContent = txt;

                if(par.length===1||idx===par.length-1){
                    p.className = 'mg-b-20 mg-x-20';
                } else {
                    p.className = 'mg-b-0 mg-x-20';
                }
                mdBd.appendChild(p);
            });
        }

        const btn = document.createElement('button');
        btn.id = 'modalBtn';
        btn.type = 'button';
        btn.className = 'btn btn-primary pd-y-12 pd-x-25 tx-semibold mg-b-20';
        btn.setAttribute('data-dismiss', 'modal');
        btn.setAttribute('aria-label', 'Close');
        btn.textContent = '확인';

        mdBd.appendChild(btn);

        document.body.appendChild(mdEl);

        $('#'+mId).modal('show');
    }

    function failModal(mId2, ttl2, par2) {

        let existingModal2 = document.getElementById(mId2);
        if (existingModal2) {
            console.log('existingModal2: ',existingModal2);
          existingModal2.remove();
        }

        const mdEl2 = document.createElement('div');
        mdEl2.id = mId2;
        mdEl2.className = 'modal fade';
        mdEl2.innerHTML = `
        <div class="modal-dialog modal-dialog-centered" role="document">
            <div class="modal-content tx-size-sm">
                <div class="modal-body tx-center pd-y-20 pd-x-20">
                <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                    <span aria-hidden="true">&times;</span>
                </button>
                <svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#DC3545" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" class="mg-y-10"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                <h4 id="failTtl" class="tx-danger tx-semibold mg-b-10">${ttl2}</h4>
                </div>
            </div>
        </div>
        `;

        const mdBd2 = mdEl2.querySelector('.modal-body');

        if(par2&&par2.length>0){
            const p = document.createElement('p');
            p.textContent = par2;
            p.className = 'mg-b-20 mg-x-20';
            mdBd2.appendChild(p);
        }

        const btn2 = document.createElement('button');
        btn2.id = 'modalBtn';
        btn2.type = 'button';
        btn2.className = 'btn btn btn-danger pd-y-12 pd-x-25 tx-semibold mg-b-20';
        btn2.setAttribute('data-dismiss', 'modal');
        btn2.setAttribute('aria-label', 'Close');
        btn2.textContent = '확인';

        mdBd2.appendChild(btn2);

        document.body.appendChild(mdEl2);
        
        $('#'+mId2).modal('show');
    }

    window.sucModal = sucModal;
    window.failModal = failModal;
}

loadScripts(
    ['./lib/jquery.min.js', './lib/bootstrap.bundle.min.js'],
    initializeModal
);