/* global ZoomMtg */
/**
 * Boots Zoom's Meeting SDK for Web with the payload the main process prepared.
 * Nothing here knows the SDK secret: the main process hands over a signed,
 * short-lived token instead.
 */
(function () {
  const boot = document.getElementById('zmeet-boot');
  const bootText = document.getElementById('zmeet-boot-text');
  const bootDetail = document.getElementById('zmeet-boot-detail');

  const report = (payload) => {
    try {
      window.zmeetMeeting?.report(payload);
    } catch (error) {
      console.error('report failed', error);
    }
  };

  const fail = (message) => {
    if (bootText) bootText.textContent = 'Zoom could not open this meeting.';
    if (bootDetail) bootDetail.textContent = message;
    report({ type: 'error', message });
  };

  const names = [];

  window.addEventListener('error', (event) => fail(event.message));
  window.addEventListener('unhandledrejection', (event) => fail(String(event.reason)));

  async function start() {
    if (!window.zmeetMeeting) return fail('The meeting bridge is missing.');
    if (typeof ZoomMtg === 'undefined') return fail('The Zoom Meeting SDK did not load.');
    const config = await window.zmeetMeeting.config();
    if (!config || config.error) return fail(config?.error ?? 'No meeting configuration.');

    ZoomMtg.setZoomJSLib(config.libPath, '/av');
    ZoomMtg.preLoadWasm();
    ZoomMtg.prepareWebSDK();

    ZoomMtg.init({
      leaveUrl: config.leaveUrl,
      isSupportAV: true,
      disableInvite: false,
      success: () => {
        boot?.remove();
        report({ type: 'joining' });
        ZoomMtg.join({
          signature: config.signature,
          sdkKey: config.sdkKey,
          meetingNumber: config.meetingNumber,
          passWord: config.password,
          userName: config.displayName,
          success: () => {
            boot?.remove();
            report({ type: 'joined', displayName: config.displayName });
            try {
              ZoomMtg.inMeetingServiceListener('onUserJoin', (data) => {
                names.push(data.userName || 'Guest');
                report({ type: 'participants', names });
              });
              ZoomMtg.inMeetingServiceListener('onUserLeave', (data) => {
                const index = names.indexOf(data.userName);
                if (index >= 0) names.splice(index, 1);
                report({ type: 'participants', names });
              });
            } catch (error) {
              console.warn('participant listener unavailable', error);
            }
          },
          error: (error) => fail(JSON.stringify(error)),
        });
      },
      error: (error) => fail(JSON.stringify(error)),
    });

    window.zmeetMeeting.onCommand((command) => {
      if (command.type === 'leave') {
        try {
          ZoomMtg.leaveMeeting({});
        } catch (error) {
          console.warn('leave failed', error);
        }
      }
    });
  }

  start().catch((error) => fail(String(error)));
})();
