"use strict";

// Haetaan div, johon ravintolat tulevat

var __awaiter =
  (this && this.__awaiter) ||
  function (thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P
        ? value
        : new P(function (resolve) {
            resolve(value);
          });
    }
    return new (P || (P = Promise))(function (resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done
          ? resolve(result.value)
          : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };

const restaurantList = document.getElementById("restaurantList");
const dayMenuBtn = document.getElementById("dayMenuBtn");
const weekMenuBtn = document.getElementById("weekMenuBtn");
let menuType = "day";
const cityFilter = document.getElementById("cityFilter");

// Lisätään nappeihin toiminnallisuus

dayMenuBtn.addEventListener("click", () => {
  menuType = "day";
  loadRestaurants();
});
weekMenuBtn.addEventListener("click", () => {
  menuType = "week";
  loadRestaurants();
});

// Kaupungin suodatin

cityFilter.addEventListener("change", () => {
  loadRestaurants();
});

// PALVELUNTARJOAJAN SUODATUS

const providerFilter = document.getElementById("providerFilter");
providerFilter.addEventListener("change", () => {
  loadRestaurants();
});
const baseUrl = "https://media1.edu.metropolia.fi/restaurant/api/v1";

// KARTTA ALUSTUS

const map = L.map("map").setView([60.1699, 24.9384], 12);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "© OpenStreetMap",
}).addTo(map);

// Tallennetaan markerit muistiin

let restaurantMarkers = [];

// Päivitetään kartan markerit

function updateMap(restaurants) {
  // Poistetaan vanhat markerit

  restaurantMarkers.forEach((marker) => map.removeLayer(marker));
  restaurantMarkers = [];

  restaurants.forEach((r) => {
    if (r.location && r.location.coordinates) {
      const [lon, lat] = r.location.coordinates;
      const marker = L.marker([lat, lon]).addTo(map);
      marker.bindPopup(`<b>${r.name}</b><br>${r.city}`);
      restaurantMarkers.push(marker);
    }
  });

  // Zoomaa automaattisesti

  if (restaurantMarkers.length > 0) {
    const group = L.featureGroup(restaurantMarkers);
    map.fitBounds(group.getBounds());
  }
}

// Ladataan ravintolat

function loadRestaurants() {
  return __awaiter(this, void 0, void 0, function* () {
    try {
      const response = yield fetch(`${baseUrl}/restaurants`);
      const restaurants = yield response.json();

      // Täytetään kaupungit valikkoon

      if (cityFilter.options.length <= 1) {
        const cities = Array.from(new Set(restaurants.map((r) => r.city)));
        cityFilter.innerHTML = '<option value="all">Kaikki</option>';
        cities.forEach((city) => {
          const option = document.createElement("option");
          option.value = city;
          option.textContent = city;
          cityFilter.appendChild(option);
        });
      }

      // Täytetään palveluntarjoajat valikkoon

      if (providerFilter.options.length <= 1) {
        const providers = Array.from(
          new Set(restaurants.map((r) => r.provider))
        );
        providerFilter.innerHTML = '<option value="all">Kaikki</option>';
        providers.forEach((provider) => {
          const option = document.createElement("option");
          option.value = provider;
          option.textContent = provider;
          providerFilter.appendChild(option);
        });
      }

      renderRestaurants(restaurants);
      updateMap(restaurants);
    } catch (error) {
      restaurantList.textContent = "Ravintoloita ei voitu ladata.";
      console.error(error);
    }
  });
}
// Näytetään ravintolat sivulla

function renderRestaurants(restaurants) {
  // Suodatetaan kaupungin mukaan

  const selectedCity = cityFilter.value;
  if (selectedCity !== "all") {
    restaurants = restaurants.filter((r) => r.city === selectedCity);
  }
  // SUODATUS PALVELUNTARJOAJAN MUKAAN

  const selectedProvider = providerFilter.value;
  if (selectedProvider !== "all") {
    restaurants = restaurants.filter((r) => r.provider === selectedProvider);
  }
  restaurantList.innerHTML = "";
  restaurants.forEach((r) => {
    const div = document.createElement("div");
    div.className = "restaurant";
    const name = document.createElement("h3");
    name.textContent = `${r.name} - ${r.city}`;
    div.appendChild(name);

    // Suosikki-painike

    const favBtn = document.createElement("button");
    favBtn.textContent = "♡";
    favBtn.style.marginLeft = "10px";

    // Tarkistetaan onko tämä ravintola jo suosikki

    const favoriteId = localStorage.getItem("favoriteRestaurant");
    if (favoriteId === r._id) {
      favBtn.textContent = "❤️";
    }
    // Kun painetaan, tallennetaan/poistetaan suosikki

    favBtn.addEventListener("click", () => {
      if (localStorage.getItem("favoriteRestaurant") === r._id) {
        localStorage.removeItem("favoriteRestaurant");
        favBtn.textContent = "♡";
      } else {
        localStorage.setItem("favoriteRestaurant", r._id);
        favBtn.textContent = "❤️";
      }
    });
    name.appendChild(favBtn);

    // Haetaan ruokalista ravintolalle

    const menuDiv = document.createElement("div");
    menuDiv.textContent = "Ladataan ruokalistaa...";
    menuDiv.style.display = "none"; // aluksi piilossa

    // Klikkaamalla ravintolan nimeä voi näyttää/piilottaa ruokalistan

    name.style.cursor = "pointer";
    name.addEventListener("click", () => {
      menuDiv.style.display =
        menuDiv.style.display === "none" ? "block" : "none";
    });
    const menuUrl =
      menuType === "day"
        ? `${baseUrl}/menus/daily/${r._id}`
        : `${baseUrl}/menus/weekly/${r._id}`;
    fetch(menuUrl)
      .then((res) => res.json())
      .then((menu) => {
        menuDiv.innerHTML = "";
        if (!menu.courses || menu.courses.length === 0) {
          menuDiv.textContent = "Ei ruokalistaa saatavilla.";
        } else {
          menu.courses.forEach((course) => {
            const p = document.createElement("p");
            p.textContent = `${course.name} - ${course.price}`;
            menuDiv.appendChild(p);
          });
        }
      })
      .catch(() => {
        menuDiv.textContent = "Ruokalistan lataus epäonnistui.";
      });
    div.appendChild(menuDiv);
    restaurantList.appendChild(div);
  });
}
// KIRJAUTUMINEN JA REKISTERÖINTI

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const userMessage = document.getElementById("userMessage");

const users = [];

// Rekisteröinti

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("regEmail").value;
  const password = document.getElementById("regPassword").value;

  if (users.find((u) => u.email === email)) {
    userMessage.textContent = "Käyttäjä on jo olemassa!";
    return;
  }

  users.push({ email, password });
  userMessage.textContent = "Rekisteröinti onnistui! Voit nyt kirjautua.";
  registerForm.reset();
});

// Kirjautuminen

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  const user = users.find((u) => u.email === email && u.password === password);

  if (user) {
    userMessage.textContent = `Tervetuloa, ${email}!`;
    loginForm.reset();
    showProfile(user);
  }
});

// OMAT TIEDOT / PROFIIILI

const profileDiv = document.getElementById("profile");
const updateProfileForm = document.getElementById("updateProfileForm");
const updateEmailInput = document.getElementById("updateEmail");
const updatePasswordInput = document.getElementById("updatePassword");
const updateMessage = document.getElementById("updateMessage");

let currentUser = null;

// Kun käyttäjä kirjautuu onnistuneesti, näytetään profiili

function showProfile(user) {
  currentUser = user;
  profileDiv.style.display = "block";
  updateEmailInput.value = user.email;
  updatePasswordInput.value = user.password;

  // Profiilikuvan esikatselu

  const updateAvatarInput = document.getElementById("updateAvatar");
  const avatarPreview = document.getElementById("avatarPreview");

  updateAvatarInput.addEventListener("change", () => {
    const file = updateAvatarInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        avatarPreview.src = e.target.result;
        avatarPreview.style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  });
}

// Päivitys lomakkeen käsittely

updateProfileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const newEmail = updateEmailInput.value;
  const newPassword = updatePasswordInput.value;

  // Päivitetään simuloidusti users-taulukko

  const userIndex = users.findIndex((u) => u.email === currentUser.email);
  if (userIndex >= 0) {
    users[userIndex].email = newEmail;
    users[userIndex].password = newPassword;
    currentUser = users[userIndex];

    updateMessage.textContent = "Tiedot päivitetty onnistuneesti!";
  }
});

const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

// Käynnistetään lataus
loadRestaurants();
