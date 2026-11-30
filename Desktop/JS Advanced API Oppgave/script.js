const API_URL = "https://api.scryfall.com";

const randomButton = document.querySelector("#random-card");
const cardContainer = document.querySelector("#card-container");
const searchForm = document.querySelector("#search-form");
const cardSearch = document.querySelector("#card-search");
const setFilter = document.querySelector("#set-filter");
const colorFilter = document.querySelector("#color-filter");
const typeFilter = document.querySelector("#type-filter");
const rarityFilter = document.querySelector("#rarity-filter");
const sortFilter = document.querySelector("#sort-filter");
const directionFilter = document.querySelector("#direction-filter");
const resultCounter = document.querySelector("#result-counter");
const searchButton = searchForm.querySelector(`button[type="submit"]`);
const resetButton = document.querySelector("#reset-filters");
const manabuttons = document.querySelectorAll("[data-color]");
const clearColorsButton = document.querySelector("#clear-colors");
const selectedIdentity = document.querySelector("#selected-identity");

// mana symbol storage

const manaSymbols = new Map();

// mana colour data

let selectedColors = [];

const colorOrder = ["w", "u", "b", "r", "g"];

const colorNames = {
    w: "White",
    u: "Blue",
    b: "Black",
    r: "Red",
    g: "Green",
    c: "Colourless",
    m: "Any multicoloured"
};

// colour identity combinations

const colorIdentityNames = {

    // default selection

    "": "Select A Colour Identity",

    // single colours

    ...colorNames,

    // dual colour combinations

    wu: "Azorius",
    wb: "Orzhov",
    wr: "Boros",
    wg: "Selesnya",
    ub: "Dimir",
    ur: "Izzet",
    ug: "Simic",
    br: "Rakdos",
    rg: "Gruul",
    bg: "Golgari",

    // tri colour combinations

    wug: "Bant",
    wub: "Esper",
    ubr: "Grixis",
    brg: "Jund",
    wrg: "Naya",
    wbg: "Abzan",
    wur: "Jeskai",
    wbr: "Mardu",
    ubg: "Sultai",
    urg: "Temur",

    // four colour combinations

    wbrg: "Dune",
    ubrg: "Glint",
    wurg: "Ink",
    wubg: "Witch",
    wubr: "Yore",

    // five colour combination
    
    wubrg: "Five Colour"
};

// loading state

let isLoading = false;

// manage loading state

function setLoading(loading) {

    isLoading = loading;

    searchButton.disabled = loading;
    randomButton.disabled = loading;
    resetButton.disabled = loading;

    searchButton.textContent = loading
    ? "Loading..."
    : "Search";

cardContainer.setAttribute("aria-busy", loading);

manabuttons.forEach(button => {

    button.disabled = loading;
});

clearColorsButton.disabled = loading;

}


// fetch random cards

async function getRandomCard() {

    if (isLoading) {
        return;
    }

    setLoading(true);

    resultCounter.textContent = "Loading random card...";

    try {

        await manaSymbolsReady;

        const response = await fetch(`${API_URL}/cards/random`);

        if (!response.ok) {
            throw new Error("Could not retrieve card");
        }

        const card = await response.json();

        cardContainer.innerHTML = "";

        displayCard(card);

        resultCounter.textContent = "Showing 1 random card";

        console.log(card);

    } catch (error) {

        console.error(error);

        resultCounter.textContent = "Could not retrieve card.";

    } finally {

        setLoading(false);

    }

}

// search cards with pagination

async function searchCards(event) {

    event.preventDefault();

    if (isLoading) {
        return;
    }

    let searchQuery = cardSearch.value.trim();

    const selectedSet = setFilter.value;
    const selectedColor = colorFilter.value;
    const selectedType = typeFilter.value;
    const selectedRarity = rarityFilter.value;

    if (selectedSet) {
        searchQuery += ` set:${selectedSet}`;
    }

// apply colour identity filter

if (selectedColor === "m") {

    searchQuery += " id:m";

} else if (selectedColor === "c") {

    searchQuery += " id:c";

} else if (selectedColor) {

    searchQuery += ` id=${selectedColor}`;

}

    if (selectedType) {
        searchQuery += ` t:${selectedType}`;
    }

    if (selectedRarity) {
        searchQuery += ` r:${selectedRarity}`;
    }

    searchQuery = searchQuery.trim();

    if (!searchQuery) {
        return;
    }

    console.log("Search query:", searchQuery);

    const selectedSort = sortFilter.value;
    const selectedDirection = directionFilter.value;

    let nextPage = `${API_URL}/cards/search?q=${encodeURIComponent(searchQuery)}&order=${selectedSort}&dir=${selectedDirection}`;

    let pageCount = 0;
    const maxPages = 3;

    let loadedCards = 0;
    let totalCards = 0;

    cardContainer.innerHTML = "";
    resultCounter. textContent = "Loading cards...";

    setLoading(true);

    try {

        await manaSymbolsReady;

        while (nextPage && pageCount < maxPages) {

            const response = await fetch(nextPage);

            if (response.status === 404) {
                cardContainer.textContent = "No cards found.";
                resultCounter.textContent = "0 cards found";
                return;
            }

            if (!response.ok) {
                throw new Error("Could not retrieve cards");
            }

            const result = await response.json();

            pageCount++;

            totalCards = result.total_cards;
            loadedCards += result.data.length;

            console.log(`Page ${pageCount} received`);
            console.log(result);

            result.data.forEach(card => {
                displayCard(card);
            });

            resultCounter.textContent =
            `Showing ${loadedCards} of ${totalCards} cards`;

            if (result.has_more) {
                nextPage = result.next_page;
            } else {
                nextPage = null;
            }

            if (nextPage && pageCount < maxPages) {
                await new Promise(resolve => setTimeout(resolve, 150));
            }
        }

        console.log(`Finished loading ${pageCount} page(s)`);

    } catch (error) {

        console.error(error);
        cardContainer.textContent = "Could not retrieve cards.";
        resultCounter.textContent = "Search failed";

    } finally {


        setLoading(false);

    }


}

// fetch magic expansions

async function getSets() {
    
    try {

        const response = await fetch (`${API_URL}/sets`);


        if (!response.ok) {
            throw new Error("Could not retrieve sets");
        }

        const result = await response.json();

        console.log(result);

        const sets = result.data.filter(set => {
            return !set.digital && set.card_count > 0;
        });

        sets.forEach(set => {

            const option = document.createElement("option");

            option.value = set.code;
            option.textContent = set.name;

            setFilter.appendChild(option);

        });

    } catch (error) {

        console.error(error);
    }

}

// fetch magic symbols

async function getManaSymbols() {

    try {

        const response = await fetch(`${API_URL}/symbology`, {
            headers: {
                Accept: "application/json"
            }
        });


        if(!response.ok) {
            throw new Error("Could not retrieve mana symbols");
        }

        const result = await response.json();

        result.data.forEach(symbol => {

            manaSymbols.set(symbol.symbol, symbol);
        });

        console.log("Mana symbols loaded:", manaSymbols.size);
    
    } catch (error) {

        console.error(error);
    }

}

// render mana cost symbols

function renderManaCost(manaCost, container) {

    if (!manaCost) {

        container.textContent = "No mana cost";
        return;
    }

    const symbols = manaCost.split(/(\{[^}]+\})/);

    symbols.forEach(symbol => {

        if (!symbol.trim()) {
            return;
        }

        const manaSymbol = manaSymbols.get(symbol);

        if (manaSymbol?.svg_uri) {

            const image = document.createElement("img");

            image.src= manaSymbol.svg_uri;
            image.alt = manaSymbol.english || symbol;
            image.title = manaSymbol.english || symbol;

            image.classList.add("mana-symbol");

            container.appendChild(image);
        } else {
            const text = document.createElement("span");

            text.textContent = symbol.trim();

            container.appendChild(text);
        }
    });
}

// reset search filters

function resetFilters() {
    
    cardContainer.innerHTML = "";

    resultCounter.textContent = "No search performed";

    resetManaSelection();

}

// event listener 

randomButton.addEventListener("click", getRandomCard);
searchForm.addEventListener("submit", searchCards);
searchForm.addEventListener("reset", resetFilters);

// display card

function displayCard(card) {

    const cardElement = document.createElement("article");

    cardElement.classList.add(
        "mtg-card",
        `rarity-${card.rarity}`
    );

    // retrieve card mana cost

    const manaCost =
        card.mana_cost ||
        card.card_faces?.[0]?.mana_cost ||
        "";

    cardElement.innerHTML = `

        <img
            class="card-image"
            src="${card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal || ""}"
            alt="${card.name}"
        >

        <h3>${card.name}</h3>

        <div class="card-mana-cost">

            <span>Mana cost:</span>

            <span class="mana-cost-symbols"></span>

        </div>

        <p>Type: ${card.type_line}</p>

        <p class="card-rarity">
            <span class="rarity-symbol">◉</span>
            ${card.rarity === "mythic" ? "Mythic Rare" : card.rarity}
        </p>

        <p>Set: ${card.set_name}</p>

        <p>Price: ${card.prices?.eur || "N/A"} EUR</p>

    `;

    // display mana symbols

    const manaCostContainer =
        cardElement.querySelector(".mana-cost-symbols");

    renderManaCost(manaCost, manaCostContainer);

    cardContainer.appendChild(cardElement);

}

// update mana selection

function updateManaSelection() {

    manabuttons.forEach(button => {

        const color = button.dataset.color;
        const isSelected = selectedColors.includes(color);

        button.classList.toggle("active", isSelected);

        button.setAttribute("aria-pressed", isSelected);

    });

    if (selectedColors.includes("c")) {

        colorFilter.value = "c";

    } else if (selectedColors.includes("m")) {

        colorFilter.value = "m";

    } else {

        colorFilter.value = colorOrder
            .filter(color => selectedColors.includes(color))
            .join("");

    }

    // display colour identity name

    selectedIdentity.textContent =
        colorIdentityNames[colorFilter.value] || "All colours";

}


// handle mana button clicks

manabuttons.forEach(button => {

    button.addEventListener("click", () => {

        const color = button.dataset.color;

        if (isLoading) return;

        if (selectedColors.includes(color)) {

            selectedColors = selectedColors.filter(
                selected => selected !== color
            );
        } else if (color === "c" || color === "m") {

            selectedColors = [color];

        } else {

            selectedColors = selectedColors.filter(
                selected => selected !== "c" && selected !== "m"
            );

            selectedColors.push(color);
        }

        updateManaSelection();
    
    });
});

// clear selected mana colours

function resetManaSelection() {

    selectedColors = [];

    updateManaSelection();
}

clearColorsButton.addEventListener("click", () => {


    if (isLoading) return;

    resetManaSelection();
});

// initial API requests

async function initializeApp() {

    await getSets();

    await new Promise(resolve => setTimeout(resolve, 100));

    await getManaSymbols();

    await new Promise(resolve => setTimeout(resolve, 100));

}

const manaSymbolsReady = initializeApp();

updateManaSelection();