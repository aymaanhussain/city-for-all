
// City For All — simplified game logic

const el = id => document.getElementById(id);
const money = n => '$' + n.toLocaleString();

// Each upgrade contains:
// Name, cost, accessibility points, inclusion points, feedback.

const buildings = {

    house: {
        name: 'Housing',
        icon: '🏠',
        cost: 5000,
        upgrades: [
            ['Ramp', 1000, 6, 0,
                'Step-free access helps residents enter their homes.'],

            ['Handrails', 500, 4, 0,
                'Handrails support people with balance difficulties.'],

            ['Wider doors', 1000, 5, 0,
                'Mobility devices have more room to pass through.']
        ]
    },

    school: {
        name: 'School',
        icon: '🏫',
        cost: 7000,
        upgrades: [
            ['Braille and tactile signs', 500, 5, 0,
                'Blind students who read Braille can navigate more independently.'],

            ['Adjustable desks and chairs', 1000, 5, 0,
                'Classrooms accommodate different bodies.'],

            ['Quiet sensory room', 1000, 5, 6,
                'Students can choose a lower-stimulation space.'],

            ['Accessible all-gender restroom', 1500, 3, 20,
                'Disabled transgender students have an accessible restroom that respects their gender.']
        ]
    },

    park: {
        name: 'Park',
        icon: '🌳',
        cost: 3000,
        upgrades: [
            ['Step-free paths', 1000, 6, 0,
                'More residents can enjoy the park.'],

            ['Benches with armrests', 500, 4, 0,
                'Residents who experience fatigue can rest.'],

            ['Inclusive playground', 1500, 5, 10,
                'Children with different needs can play together.']
        ]
    },

    bus: {
        name: 'Transit',
        icon: '🚌',
        cost: 5000,
        upgrades: [
            ['Wheelchair lift', 1500, 7, 0,
                'Wheelchair users can board the bus.'],

            ['Audio and visual announcements', 1000, 6, 6,
                'Travel information is available in multiple formats.'],

            ['Priority seating', 500, 4, 4,
                'Residents who cannot stand for long can sit.']
        ]
    },

    shelter: {
        name: 'Shelter',
        icon: '🏢',
        cost: 6000,
        upgrades: [
            ['Step-free entrance', 1000, 6, 0,
                'Mobility device users can enter the shelter.'],

            ['Accessible private restroom', 1500, 4, 16,
                'Residents can receive personal assistance in privacy.'],

            ['Private all-gender care space', 1000, 2, 20,
                'Residents of different genders can receive personal care with dignity.'],

            ['Backup power', 1500, 4, 0,
                'Residents who rely on powered equipment have backup support.']
        ]
    }
};

const types = Object.keys(buildings);

let budget, mission, city, selected, inspected;
let policy, alerts, paths;

// Display messages

function say(text) {
    el('message').textContent = text;
}

function feedback(text) {
    say(text);

    const p = document.createElement('p');
    p.textContent = text;

    el('feedback').prepend(p);
}

// Create a button

function addButton(parent, text, action, disabled = false) {
    const b = document.createElement('button');

    b.type = 'button';
    b.textContent = text;
    b.disabled = disabled;

    b.addEventListener('click', action);
    parent.appendChild(b);

    return b;
}

// Find a building in the city

function find(type) {
    return city.findIndex(b => b && b.type === type);
}

// Check if a building has an upgrade

function has(type, upgrade, dry = false) {
    const n = find(type);

    return n >= 0 &&
        (!dry || n < 24) &&
        city[n].upgrades.includes(upgrade);
}

// Reserve money for remaining buildings and missions

function reserve() {
    return 10000 + types
        .filter(t => find(t) < 0)
        .reduce((s, t) => s + buildings[t].cost, 0);
}

// Calculate scores

function scores() {
    let a = 0;
    let i = alerts ? 20 : 0;
    let g = find('park') >= 0 ? 10 : 0;

    city.filter(Boolean).forEach(b => {

        b.upgrades.forEach(n => {
            a += buildings[b.type].upgrades[n][2];
            i += buildings[b.type].upgrades[n][3];
        });

    });

    if (policy === 'electric') {
        a += 10;
        g += 55;
    }

    if (policy === 'bike') {
        a -= 15;
        g += 55;
    }

    return [
        Math.max(0, Math.min(100, a)),
        Math.min(100, i),
        Math.min(100, g)
    ];
}

// Start or restart the game

function reset() {
    budget = 60000;
    mission = 1;

    city = Array(36).fill(null);

    selected = null;
    inspected = null;
    policy = null;

    alerts = false;
    paths = new Set();

    el('feedback').replaceChildren();
    el('choices').replaceChildren();

    el('title').textContent =
        'Mission 1: Build an Inclusive City';

    el('description').textContent =
        'Build one of each facility. Click a building to purchase individual upgrades.';

    say('Welcome! Select a building and choose an empty tile.');

    el('restart').disabled = false;

    render();
}

// Update the game interface

function render() {

    const [a, i, g] = scores();

    el('budget').textContent = money(budget);
    el('access').textContent = a + '/100';
    el('inclusion').textContent = i + '/100';
    el('green').textContent = g + '/100';

    el('selection').textContent =
        mission !== 1
            ? 'Construction phase complete.'
            : selected
                ? 'Selected: ' + buildings[selected].name
                : 'Choose a building or inspect one on the map.';

    // Construction menu

    el('buildings').replaceChildren();

    types.forEach(type => {

        const b = buildings[type];

        const btn = addButton(
            el('buildings'),

            `${b.icon} ${b.name} — ${money(b.cost)}${find(type) >= 0 ? ' ✓' : ''}`,

            () => {
                selected = type;
                inspected = null;

                render();

                el('city')
                    .children[city.findIndex(t => !t)]
                    ?.focus({ preventScroll: true });
            },

            mission !== 1 || find(type) >= 0
        );

        if (selected === type) {
            btn.classList.add('selected');
        }

    });

    // City map

    const focus = document.activeElement?.dataset.tile;

    el('city').replaceChildren();

    city.forEach((b, n) => {

        const flooded = mission >= 3 && n >= 24;

        const icon = b
            ? buildings[b.type].icon
            : paths.has(n)
                ? '▰'
                : flooded
                    ? '🌊'
                    : n >= 24
                        ? '⚠'
                        : '🌱';

        const label = b
            ? buildings[b.type].name +
                (b.upgrades.length ? ' 🔧' : '')
            : paths.has(n)
                ? 'Path'
                : flooded
                    ? 'Flooded'
                    : n >= 24
                        ? 'Flood risk'
                        : 'Land';

        const tile = addButton(
            el('city'),
            icon,
            () => clickTile(n),
            mission === 4
        );

        tile.className = 'tile';
        tile.dataset.tile = n;

        if (n >= 24) {
            tile.classList.add('risk');
        }

        if (b) {
            tile.classList.add('built');
        }

        if (flooded) {
            tile.classList.add('flooded');
        }

        if (paths.has(n)) {
            tile.classList.add('path');
        }

        if (inspected === n) {
            tile.classList.add('active');
        }

        const small = document.createElement('small');
        small.textContent = label;
        tile.appendChild(small);

        tile.setAttribute(
            'aria-label',
            `Row ${Math.floor(n / 6) + 1}, column ${n % 6 + 1}: ${label}${flooded ? ', flooded' : ''}`
        );

    });

    if (focus !== undefined) {
        el('city').children[Number(focus)]
            ?.focus({ preventScroll: true });
    }

    renderUpgrades();

    el('next').textContent =
        mission >= 3 ? 'View Final Results' : 'Next Mission';

    el('next').disabled =
        mission === 4 ||
        (mission === 1 && types.some(t => find(t) < 0)) ||
        (mission === 2 && !policy);
}

// Handle clicking a city tile

function clickTile(n) {

    if (mission === 4) return;

    // Inspect an existing building

    if (city[n]) {
        inspected = n;
        selected = null;
        render();
        return;
    }

    // Construct evacuation paths during the flood

    if (mission === 3) {

        if (n >= 24 || paths.has(n)) {
            return say('Choose unused dry land.');
        }

        if (budget < 500) {
            return say('Not enough money for a path.');
        }

        budget -= 500;

        paths.add(n);

        say('Path built. Connect housing to the shelter.');

        render();
        return;
    }

    // Construct a building

    if (mission !== 1 || !selected) {
        return say('Select a building first.');
    }

    const b = buildings[selected];

    if (budget < reserve()) {
        return say('Keep money for later missions.');
    }

    budget -= b.cost;

    city[n] = {
        type: selected,
        upgrades: []
    };

    selected = null;
    inspected = n;

    say(b.name + ' constructed. Choose improvements.');

    render();
}

// Building upgrade menu

function renderUpgrades() {

    const panel = el('upgrades');
    panel.replaceChildren();

    const b = inspected === null
        ? null
        : city[inspected];

    el('upgrade-title').textContent = b
        ? buildings[b.type].name + ' upgrades'
        : 'Building upgrades';

    if (!b) {
        panel.textContent =
            'Click a building on the map to inspect it.';
        return;
    }

    buildings[b.type].upgrades.forEach(
        ([name, cost, a, i, text], n) => {

            const installed = b.upgrades.includes(n);

            addButton(
                panel,

                `${name} — ${money(cost)}${installed ? ' ✓' : ''}`,

                () => {

                    if (
                        mission !== 1 ||
                        b.upgrades.includes(n) ||
                        budget - cost < reserve()
                    ) {
                        return;
                    }

                    budget -= cost;

                    b.upgrades.push(n);

                    feedback(text);

                    render();
                },

                installed ||
                mission !== 1 ||
                budget - cost < reserve()
            );

        }
    );
}

// Mission 2: Sustainability

function sustainability() {

    mission = 2;
    selected = null;
    inspected = null;

    el('title').textContent =
        'Mission 2: Sustainable for Whom?';

    el('description').textContent =
        'Reduce emissions without excluding residents.';

    say(
        'Choose a transportation policy. Both reduce emissions in this scenario.'
    );

    el('choices').replaceChildren();

    const options = [
        ['bike', 'Replace buses with bike lanes', 2000],
        ['electric', 'Accessible electric buses and bike lanes', 6000]
    ];

    options.forEach(([key, name, cost]) => {

        addButton(
            el('choices'),

            name + ' — ' + money(cost),

            () => {

                if (policy || budget < cost) return;

                budget -= cost;
                policy = key;

                el('choices').replaceChildren();

                feedback(
                    key === 'bike'
                        ? 'Removing buses excludes residents who cannot cycle. This illustrates eco-ableism.'
                        : 'Accessible electric buses preserve mobility while reducing emissions.'
                );

                render();

            },

            budget < cost
        );

    });

    render();
}

// Mission 3: Natural disaster

function flood() {

    mission = 3;
    inspected = null;

    el('title').textContent =
        'Mission 3: Flood Emergency';

    el('description').textContent =
        'Click empty dry tiles to construct step-free paths ($500 each) connecting dry housing to a dry shelter.';

    say(
        'The bottom two rows are flooded. Build a safe route and choose accessible emergency alerts.'
    );

    el('choices').replaceChildren();

    addButton(
        el('choices'),

        'Text, audio and visual alerts — $500',

        () => {

            if (alerts || budget < 500) return;

            budget -= 500;
            alerts = true;

            el('choices').replaceChildren();

            feedback(
                'Warnings are available in multiple formats.'
            );

            render();
        },

        budget < 500
    );

    render();
}

// Check if housing and shelter are connected

function connected() {

    const start = find('house');
    const end = find('shelter');

    // Buildings must be outside the flooded area.

    if (
        start < 0 ||
        end < 0 ||
        start >= 24 ||
        end >= 24
    ) {
        return false;
    }

    const queue = [start];
    const seen = new Set(queue);

    // Breadth-first search

    while (queue.length) {

        const n = queue.shift();

        if (n === end) return true;

        const r = Math.floor(n / 6);
        const c = n % 6;

        const neighbors = [
            [r - 1, c],
            [r + 1, c],
            [r, c - 1],
            [r, c + 1]
        ];

        for (const [y, x] of neighbors) {

            const k = y * 6 + x;

            if (
                y >= 0 &&
                y < 4 &&
                x >= 0 &&
                x < 6 &&
                !seen.has(k) &&
                (paths.has(k) || k === end)
            ) {
                seen.add(k);
                queue.push(k);
            }
        }
    }

    return false;
}

// Final city evaluation

function finish() {

    mission = 4;

    const checks = [

        [
            has('shelter', 0, true),
            'Dry step-free shelter'
        ],

        [
            has('shelter', 1, true) &&
            has('shelter', 2, true),
            'Accessible private and all-gender care'
        ],

        [
            policy === 'electric',
            'Accessible emergency transport'
        ],

        [
            connected() &&
            has('house', 0, true) &&
            has('shelter', 0, true),
            'Connected step-free evacuation route'
        ],

        [
            has('shelter', 3, true),
            'Shelter backup power'
        ],

        [
            alerts,
            'Accessible emergency alerts'
        ]
    ];

    const ready = checks.filter(([ok]) => ok).length;

    const [a, i, g] = scores();

    el('title').textContent =
        'Final City Evaluation';

    el('description').textContent =
        'A successful city must consider accessibility, dignity and sustainability together.';

    say(
        `Emergency preparedness: ${ready}/6\n\n` +

        checks.map(([ok, text]) =>
            (ok ? '✓ ' : 'Missing: ') + text
        ).join('\n') +

        '\n\n' +

        (
            a >= 65 &&
            i >= 60 &&
            g >= 60 &&
            ready === 6

                ? 'Your city meets the inclusion goals!'

                : 'Your city still has barriers. Try another design.'
        )
    );

    el('choices').replaceChildren();

    render();
}

// Mission progression

el('next').addEventListener('click', () => {

    if (mission === 1) {
        sustainability();
    }

    else if (mission === 2) {
        flood();
    }

    else if (mission === 3) {
        finish();
    }
});

// Restart without reloading the website

el('restart').addEventListener('click', reset);

// Initialize the game

reset();
