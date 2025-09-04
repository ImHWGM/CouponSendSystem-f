/**
 * 로그인 대기 화면 관리
 * 세션 충돌 시 새로운 로그인 시도자를 위한 대기 화면
 */
class LoginWaitingManager {
  constructor() {
    this.conflictId = null;
    this.pollInterval = null;
    this.countdownTimer = null;
    this.websocket = null;
  }

  /**
   * 세션 충돌 감지 시 대기 화면 표시
   */
  showWaitingScreen(conflictId) {
    this.conflictId = conflictId;

    // WebSocket 연결
    this.connectWebSocket();

    // 대기 화면 모달 생성
    const modal = this.createWaitingModal();
    document.body.appendChild(modal);

    // 모달 표시
    $(modal).modal({
      backdrop: 'static',
      keyboard: false
    });
    $(modal).modal('show');

    // 30초 카운트다운 시작
    this.startCountdown(30);

    // 폴링 시작 (WebSocket 백업용)
    this.startPolling();
  }

  createWaitingModal() {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'loginWaitingModal';
    modal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-info text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-hourglass-half"></i>
                            계정 활동 중
                        </h5>
                    </div>
                    <div class="modal-body text-center">
                        <div class="mb-4">
                            <div class="spinner-border text-primary mb-3" role="status" style="width: 3rem; height: 3rem;">
                                <span class="visually-hidden">Loading...</span>
                            </div>
                            <h6>현재 계정이 다른 곳에서 사용 중입니다</h6>
                            <p class="text-muted">기존 사용자의 응답을 기다리고 있습니다.</p>
                        </div>
                        
                        <div class="card border-info mb-3">
                            <div class="card-body">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <span class="fw-bold">자동 로그인까지:</span>
                                    <span id="waiting-countdown" class="badge bg-info fs-6">30초</span>
                                </div>
                                <div class="progress">
                                    <div id="waiting-progress" class="progress-bar progress-bar-striped progress-bar-animated bg-info" 
                                         style="width: 100%"></div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="alert alert-light">
                            <small class="text-muted">
                                <i class="fas fa-info-circle"></i>
                                기존 사용자가 30초 내에 응답하지 않으면 자동으로 로그인됩니다.
                            </small>
                        </div>
                    </div>
                    <div class="modal-footer justify-content-center">
                        <button type="button" class="btn btn-outline-secondary" onclick="loginWaitingManager.cancelWaiting()">
                            <i class="fas fa-times"></i> 취소
                        </button>
                    </div>
                </div>
            </div>
        `;

    return modal;
  }

  connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/session-conflict?userId=pending_${this.conflictId}`;

    this.websocket = new WebSocket(wsUrl);

    this.websocket.onopen = (event) => {
      console.log('대기화면 WebSocket 연결 성공:', event);
    };

    this.websocket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      console.log('대기화면 WebSocket 메시지 수신:', message);

      if (message.type === 'CONFLICT_RESULT' && message.conflictId
        === this.conflictId) {
        this.handleConflictResult(message);
      }
    };

    this.websocket.onclose = (event) => {
      console.log('대기화면 WebSocket 연결 종료:', event);
    };

    this.websocket.onerror = (error) => {
      console.error('대기화면 WebSocket 오류:', error);
    };
  }

  startCountdown(seconds) {
    let remaining = seconds;
    const countdownElement = document.getElementById('waiting-countdown');
    const progressElement = document.getElementById('waiting-progress');

    this.countdownTimer = setInterval(() => {
      remaining--;
      countdownElement.textContent = `${remaining}초`;

      // 진행바 업데이트
      const progress = (remaining / seconds) * 100;
      progressElement.style.width = `${progress}%`;

      // 색상 변경 (10초 이하일 때)
      if (remaining <= 10) {
        progressElement.className = 'progress-bar progress-bar-striped progress-bar-animated bg-warning';
        countdownElement.className = 'badge bg-warning fs-6';
      }

      if (remaining <= 0) {
        clearInterval(this.countdownTimer);
        // 타임아웃은 서버에서 처리되므로 여기서는 대기만
      }
    }, 1000);
  }

  startPolling() {
    this.pollInterval = setInterval(() => {
      this.checkConflictStatus();
    }, 2000); // 2초마다 폴링
  }

  checkConflictStatus() {
    fetch(`/api/session-conflict/status/${this.conflictId}`)
    .then(response => response.json())
    .then(data => {
      if (data.status !== 'PENDING') {
        this.handleConflictResult({
          result: data.status,
          message: data.message
        });
      }
    })
    .catch(error => {
      console.error('충돌 상태 확인 오류:', error);
    });
  }

  handleConflictResult(message) {
    this.cleanup();

    switch (message.result) {
      case 'APPROVED':
      case 'TIMEOUT':
        this.showSuccessAndLogin(message.message);
        break;
      case 'REJECTED':
        this.showRejectionAndRedirect(message.message);
        break;
    }
  }

  showSuccessAndLogin(message) {
    this.closeWaitingModal();

    // 성공 메시지 표시
    const successModal = this.createResultModal(
      '로그인 승인',
      'fas fa-check-circle text-success',
      message,
      'btn-success',
      '로그인하기',
      () => {
        // 실제 로그인 처리 - 원래 로그인 프로세스 재개
        this.proceedWithLogin();
      }
    );

    document.body.appendChild(successModal);
    $(successModal).modal('show');
  }

  showRejectionAndRedirect(message) {
    this.closeWaitingModal();

    // 거부 메시지 표시
    const rejectionModal = this.createResultModal(
      '로그인 거부됨',
      'fas fa-times-circle text-danger',
      message,
      'btn-danger',
      '확인',
      () => {
        window.location.href = '/';
      }
    );

    document.body.appendChild(rejectionModal);
    $(rejectionModal).modal('show');
  }

  createResultModal(title, iconClass, message, btnClass, btnText, btnCallback) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-body text-center p-4">
                        <i class="${iconClass} fa-3x mb-3"></i>
                        <h5>${title}</h5>
                        <p>${message}</p>
                        <button type="button" class="btn ${btnClass} btn-lg" id="resultButton">
                            ${btnText}
                        </button>
                    </div>
                </div>
            </div>
        `;

    modal.querySelector('#resultButton').onclick = btnCallback;
    return modal;
  }

  proceedWithLogin() {
    // 충돌 해결 후 실제 로그인 완료 처리
    fetch(`/api/session-conflict/complete-login/${this.conflictId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'same-origin'
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        // 로그인 완료 - 적절한 페이지로 리다이렉트
        const isAdmin = window.location.pathname.includes('/admin/');
        const nic = isAdmin ? 'admin' : 'user';
        window.location.href = `../${nic}/board.html`;
      } else {
        alert('로그인 완료 처리 중 오류가 발생했습니다: ' + data.message);
        window.location.href = '/';
      }
    })
    .catch(error => {
      console.error('로그인 완료 처리 오류:', error);
      alert('로그인 완료 처리 중 오류가 발생했습니다.');
      window.location.href = '/';
    });
  }

  cancelWaiting() {
    this.cleanup();
    this.closeWaitingModal();
    // 로그인 페이지로 리다이렉트
    window.location.href = '/';
  }

  closeWaitingModal() {
    const modal = document.getElementById('loginWaitingModal');
    if (modal) {
      $(modal).modal('hide');
      setTimeout(() => {
        modal.remove();
      }, 500);
    }
  }

  cleanup() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }
  }
}

// 전역 인스턴스
window.loginWaitingManager = new LoginWaitingManager();