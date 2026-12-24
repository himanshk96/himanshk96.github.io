// Visitor analytics (PostHog). Does nothing if POSTHOG_KEY is empty.
// The project key is public by design; never put a personal "phx_" key here.
(function () {
    const POSTHOG_KEY = 'phc_nqwyyPCzAM96nspBXea5rL3ZyRfDFD8gfXXgnH7kCuqA';
    const POSTHOG_HOST = 'https://us.i.posthog.com';
    if (!POSTHOG_KEY) return;

    // Nothing loads or is stored until the visitor allows it. Their answer is kept in this
    // browser. ?notrack=1 on any page answers no, and ?notrack=0 forgets the answer.
    const ANSWER = 'tracking';
    const params = new URLSearchParams(location.search);
    let answer = 'no'; // if storage is blocked we could never remember a no, so don't ask
    try {
        const choice = params.get('notrack');
        if (choice === '1' || localStorage.getItem('notrack') === '1') localStorage.setItem(ANSWER, 'no');
        localStorage.removeItem('notrack'); // the opt-out flag from before the dialog
        if (choice === '0') localStorage.removeItem(ANSWER);
        answer = localStorage.getItem(ANSWER);
    } catch { /* storage blocked */ }

    // Company links: https://himanshk96.github.io/?ref=robinhood
    // Any name works, no setup needed. It is sent as a "company_link_opened" event, added as
    // "company" to everything else in that visit, and saved on the visitor's profile.
    const company = (params.get('ref') || '')
        .trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

    function track() {
        // PostHog's loader snippet, unmodified.
        !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted markUserActivity captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
        posthog.init(POSTHOG_KEY, {
            api_host: POSTHOG_HOST,
            defaults: '2026-08-30',
            person_profiles: 'always', // keep a profile per visitor, so repeat visits are grouped
            loaded: (ph) => {
                if (!company) return;
                ph.register_for_session({ company });
                ph.setPersonProperties({ latest_company: company }, { first_company: company });
                ph.capture('company_link_opened');
            },
        });
    }

    function forget() {
        for (const key of Object.keys(localStorage)) if (/^(__)?ph_/.test(key)) localStorage.removeItem(key);
        for (const cookie of document.cookie.split('; ')) {
            const name = cookie.split('=')[0];
            if (!/^(__)?ph_/.test(name)) continue;
            document.cookie = `${name}=; path=/; max-age=0`;
            document.cookie = `${name}=; path=/; domain=.${location.hostname}; max-age=0`;
        }
    }

    function ask() {
        const box = document.createElement('section');
        box.id = 'consent';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-labelledby', 'consent-title');
        box.setAttribute('aria-describedby', 'consent-text');
        box.innerHTML = `
            <h2 id="consent-title">Mind if I count you?</h2>
            <p id="consent-text">If you allow it, this site uses cookies to record your visit: the pages you open, what you click, your approximate location and a replay of your session. If not, nothing is recorded.</p>
            <div><button type="button" value="yes">Allow</button><button type="button" value="no">No thanks</button></div>`;
        box.addEventListener('click', (e) => {
            const reply = e.target.closest('button')?.value;
            if (!reply) return;
            const before = answer;
            answer = reply;
            localStorage.setItem(ANSWER, reply);
            box.remove();
            showLink();
            if (reply === 'yes' && before !== 'yes') track();
            if (reply === 'no' && before === 'yes') { window.posthog?.opt_out_capturing?.(); location.reload(); }
        });
        document.body.append(box);
    }

    // Lets people change their answer later.
    function showLink() {
        if (document.querySelector('.privacy')) return;
        const footer = document.createElement('footer');
        footer.className = 'privacy';
        footer.innerHTML = '<button type="button">privacy</button>';
        footer.firstChild.addEventListener('click', () => { if (!document.getElementById('consent')) ask(); });
        document.querySelector('.page').append(footer);
    }

    if (answer === 'yes') track();
    if (answer === 'no') { try { forget(); } catch { /* storage blocked */ } } // PostHog can save once more as the page closes
    document.addEventListener('DOMContentLoaded', () => {
        if (answer) return showLink();
        ask();
        // Carry an unanswered company link to the next page without storing it.
        if (company) document.querySelectorAll('.tabs a').forEach((a) => {
            a.addEventListener('click', () => { if (!answer) a.search = `?ref=${company}`; });
        });
    });
})();
