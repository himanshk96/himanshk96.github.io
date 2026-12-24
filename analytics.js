// Visitor analytics (PostHog). Does nothing until POSTHOG_KEY is set.
// The project key is public by design; never put a personal "phx_" key here.
(function () {
    const POSTHOG_KEY = ''; // starts with "phc_"
    const POSTHOG_HOST = 'https://us.i.posthog.com'; // or https://eu.i.posthog.com
    if (!POSTHOG_KEY) return;

    // Open any page with ?notrack=1 to stop tracking in that browser, ?notrack=0 to resume.
    const OPT_OUT = 'notrack';
    let off = false;
    try {
        const choice = new URLSearchParams(location.search).get(OPT_OUT);
        if (choice === '1') localStorage.setItem(OPT_OUT, '1');
        if (choice === '0') localStorage.removeItem(OPT_OUT);
        off = localStorage.getItem(OPT_OUT) === '1';
    } catch { /* storage blocked: track without the opt-out */ }

    document.addEventListener('DOMContentLoaded', () => {
        const note = document.createElement('footer');
        note.className = 'privacy';
        const link = document.createElement('a');
        link.href = off ? '?notrack=0' : '?notrack=1';
        link.textContent = off ? 'Turn on' : 'Turn off';
        note.append(off
            ? 'Visit tracking is off in this browser. '
            : 'This site uses PostHog cookies to record visits, including approximate location, clicks and session replays. ', link);
        document.querySelector('.page').append(note);
    });
    if (off) return;

    // Company links: https://himanshk96.github.io/?ref=robinhood
    // Any name works, no setup needed. It is sent as a "company_link_opened" event, added as
    // "company" to everything else in that visit, and saved on the visitor's profile.
    const company = (new URLSearchParams(location.search).get('ref') || '')
        .trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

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
})();
