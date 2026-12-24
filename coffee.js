// "Invite me for coffee" on the about page. The link goes to a Google Calendar booking page, which
// shows open times only. Except on phones, it opens in a floating window over the page instead.
// Nothing loads from Google (so it sets no cookies) until the visitor asks to see the times.
(function () {
    const link = document.getElementById('coffee-link');
    let box;

    function build() {
        const url = new URL(link.href);
        url.searchParams.set('gv', 'true'); // Google's embedded layout
        box = document.createElement('dialog');
        box.id = 'coffee-box';
        box.setAttribute('aria-labelledby', 'coffee-box-title');
        box.innerHTML = `
            <header>
                <h2 id="coffee-box-title">Let's debug life over coffee.</h2>
                <a target="_blank" rel="noopener">open in a new tab</a>
                <button type="button" aria-label="Close" autofocus>&times;</button>
            </header>
            <div><p>Grinding the beans&hellip;</p><iframe title="Pick a time for coffee with Himanshu"></iframe></div>`;
        box.querySelector('a').href = link.href;
        box.querySelector('button').addEventListener('click', () => box.close());
        // A click on the dimmed page around the window lands on the dialog element itself.
        box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
        const frame = box.querySelector('iframe');
        frame.addEventListener('load', () => box.querySelector('p')?.remove());
        frame.src = url;
        document.body.append(box);
    }

    link.addEventListener('click', (e) => {
        // Phones, and people who asked for a new tab, get Google's own page.
        if (innerWidth < 700 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (!box) build();
        box.showModal();
    });
})();
