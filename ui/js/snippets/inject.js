(function () {
    var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/></svg>';
    var STATUS_CLASS = { Active: 'lcmActive', Disabled: 'lcmDisabled', Locked: 'lcmLocked' };

    function el(tag, className, text) {
        var node = document.createElement(tag);
        node.className = className;
        if (text) { node.textContent = text; }
        return node;
    }

    function refresh(linkId, button, label, message, dateCell, statusCell) {
        function done(ok, text) {
            button.disabled = false;
            label.textContent = 'Refresh';
            message.className = 'saa-msg ' + (ok ? 'saa-ok' : 'saa-err');
            message.textContent = (ok ? '✔ ' : '✖ ') + text;
        }
        button.disabled = true;
        label.textContent = 'Refreshing…';
        message.textContent = '';

        var xhr = new XMLHttpRequest();
        xhr.open('POST', PluginHelper.getPluginRestUrl('SingleAccountAggregation/links/' + linkId), true);
        xhr.setRequestHeader('X-XSRF-TOKEN', PluginHelper.getCsrfToken());
        xhr.setRequestHeader('Accept', 'application/json');
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) { return; }
            var data;
            try { data = JSON.parse(xhr.responseText); } catch (e) { data = null; }
            if (xhr.status !== 200 || !data) {
                done(false, 'Request failed (HTTP ' + xhr.status + ')');
            } else if (!data.success) {
                done(false, data.message);
            } else {
                if (data.lastRefresh) { dateCell.textContent = data.lastRefresh; }
                var status = statusCell.querySelector('.lcmActive, .lcmDisabled, .lcmLocked');
                // shortcut: status label is English only, use message keys if the portal is localised
                if (status && STATUS_CLASS[data.status]) {
                    status.className = STATUS_CLASS[data.status];
                    status.textContent = data.status;
                }
                done(true, 'Refreshed');
            }
        };
        xhr.send();
    }

    function addButtons() {
        var table = document.getElementById('appAcctTbl');
        if (!table || table.getAttribute('data-saa')) { return; }
        table.setAttribute('data-saa', 'true');

        Array.prototype.forEach.call(table.rows, function (row) {
            if (row.classList.contains('skip')) {
                row.cells[0].colSpan += 1;
                return;
            }
            var marker = row.querySelector('input.displayButtonMarker');
            if (!marker) {
                if (row.querySelector('th')) { row.appendChild(el('th', '', 'Refresh')); }
                return;
            }
            var dateCell = row.cells[row.cells.length - 1];
            var statusCell = row.cells[row.cells.length - 2];
            var accountName = statusCell.previousElementSibling.previousElementSibling.textContent.trim();
            var title = 'Refresh ' + row.querySelector('a.disclosure').textContent.trim() +
                ' account ' + accountName + ' from the target system';

            var cell = el('td', 'saa-cell');
            // type=button so the click never submits the surrounding JSF form
            var button = el('button', 'saa-btn');
            button.type = 'button';
            button.title = title;
            button.setAttribute('aria-label', title);
            button.innerHTML = ICON;
            var label = button.appendChild(el('span', '', 'Refresh'));
            var message = el('span', 'saa-msg');
            message.setAttribute('role', 'status');
            button.onclick = function () {
                refresh(marker.id, button, label, message, dateCell, statusCell);
            };
            cell.appendChild(button);
            cell.appendChild(message);
            row.appendChild(cell);
        });
    }

    // The accounts table is loaded and re-rendered by AJAX, so watch for it.
    new MutationObserver(addButtons).observe(document.documentElement, { childList: true, subtree: true });
    addButtons();
})();
