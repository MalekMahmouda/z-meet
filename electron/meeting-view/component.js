/**
 * Zoom's Meeting SDK Component View, wrapped in Z-Meet's own chrome.
 *
 * The SDK renders the meeting into #zmeet-zoom-root; the header, the toolbar
 * strip and its buttons belong to Z-Meet and drive the SDK through its public
 * client API. Zoom's attribution and legal notices stay visible.
 */
(function () {
  const boot = document.getElementById('zmeet-boot');
  const bootText = document.getElementById('zmeet-boot-text');
  const bootDetail = document.getElementById('zmeet-boot-detail');
  const toolbar = document.getElementById('zmeet-toolbar');
  const root = document.getElementById('zmeet-zoom-root');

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

  const setButton = (action, pressed, label) => {
    const button = toolbar?.querySelector(`[data-action="${action}"]`);
    if (!button) return;
    button.setAttribute('aria-pressed', String(pressed));
    const text = button.querySelector('.zmeet-btn__label');
    if (text && label) text.textContent = label;
  };

  window.addEventListener('error', (event) => fail(event.message));
  window.addEventListener('unhandledrejection', (event) => fail(String(event.reason)));

  async function start() {
    if (!window.zmeetMeeting) return fail('The meeting bridge is missing.');
    const embedded = window.ZoomMtgEmbedded || window['@zoom/meetingsdk'];
    if (!embedded || typeof embedded.createClient !== 'function') return fail('The Zoom Component View did not load.');

    const config = await window.zmeetMeeting.config();
    if (!config || config.error) return fail(config?.error ?? 'No meeting configuration.');

    const client = embedded.createClient();
    const width = Math.max(640, root.clientWidth);
    const height = Math.max(360, root.clientHeight);

    await client.init({
      zoomAppRoot: root,
      language: 'en-US',
      customize: {
        video: {
          isResizable: false,
          viewSizes: { default: { width, height } },
        },
        // Zoom's default component toolbar stays: it carries the camera, share
        // and chat controls the component API does not expose. Z-Meet restyles
        // it in component.css and adds its own strip for mute/participants/leave.
        meetingInfo: [],
      },
    });

    report({ type: 'joining' });
    await client.join({
      signature: config.signature,
      sdkKey: config.sdkKey,
      meetingNumber: config.meetingNumber,
      password: config.password,
      userName: config.displayName,
    });

    boot?.remove();
    if (toolbar) toolbar.hidden = false;
    report({ type: 'joined', displayName: config.displayName });

    let muted = false;

    toolbar?.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const action = button.getAttribute('data-action');
      try {
        if (action === 'mute') {
          muted = !muted;
          await client.mute(muted);
          setButton('mute', muted, muted ? 'Unmute' : 'Mute');
        } else if (action === 'participants') {
          const attendees = client.getAttendeeslist() || [];
          report({ type: 'participants', names: attendees.map((user) => user.userName).filter(Boolean) });
        } else if (action === 'leave') {
          await client.leaveMeeting();
          report({ type: 'left' });
        }
      } catch (error) {
        report({ type: 'error', message: String(error && error.message ? error.message : error) });
      }
    });

    // Development aid: lets the main process log what Zoom actually rendered,
    // so the skin can target real elements instead of guesses.
    setTimeout(() => {
      try {
        report({ type: 'dom', html: root.innerHTML.slice(0, 20000) });
      } catch (error) {
        console.warn('dom dump failed', error);
      }
    }, 4000);

    // Zoom's own participant events keep Z-Meet's counts honest.
    try {
      client.on('user-added', (payload) => {
        const names = (payload || []).map((user) => user.userName).filter(Boolean);
        if (names.length) report({ type: 'participants', names });
      });
      client.on('user-removed', () => report({ type: 'participants', names: [] }));
    } catch (error) {
      console.warn('participant events unavailable', error);
    }
  }

  start().catch((error) => fail(String(error)));
})();
