// "Invite me for coffee" on the about page. The link goes to a Google Calendar booking page, which
// shows open times only. On wide screens it opens the times in the page instead. Nothing loads from
// Google (so it sets no cookies) until the visitor asks to see them.
(function () {
    const link = document.getElementById('coffee-link');
    const times = document.getElementById('coffee-times');
    const invite = link.textContent;

    link.addEventListener('click', (e) => {
        // Narrow screens, and people who asked for a new tab, get Google's own page.
        if (innerWidth < 1000 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (!times.firstChild) {
            const url = new URL(link.href);
            url.searchParams.set('gv', 'true'); // Google's embedded layout
            const frame = document.createElement('iframe');
            frame.src = url;
            frame.title = 'Pick a time for coffee with Himanshu';
            const tab = document.createElement('a');
            tab.href = link.href;
            tab.target = '_blank';
            tab.rel = 'noopener';
            tab.textContent = 'open in a new tab';
            times.append(frame, tab);
        }
        times.hidden = !times.hidden;
        link.textContent = times.hidden ? invite : 'Maybe later';
    });
})();
