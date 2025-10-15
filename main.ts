// Haetaan div, johon ravintolat tulevat

const restaurantList = document.getElementById("restaurantList")!;
const dayMenuBtn = document.getElementById("dayMenuBtn")!;
const weekMenuBtn = document.getElementById("weekMenuBtn")!;
let menuType: "day" | "week" = "day"; // oletuksena päivän ruokalista
const cityFilter = document.getElementById("cityFilter") as HTMLSelectElement;

// Lisätään nappeihin toiminnallisuus

dayMenuBtn.addEventListener("click", () => {
  menuType = "day";
  loadRestaurants();
});

weekMenuBtn.addEventListener("click", () => {
  menuType = "week";
  loadRestaurants();
});

cityFilter.addEventListener("change", () => {
  loadRestaurants();
});


// API perusosoite

type Restaurant = {
  _id: string;
  name: string;
  city: string;
  latitude?: number;
  longitude?: number;
};

const baseUrl = "https://media1.edu.metropolia.fi/restaurant/api/v1";

// Ladataan ravintolat

async function loadRestaurants() {
  try {
    const response = await fetch(`${baseUrl}/restaurants`);
    const restaurants: Restaurant[] = await response.json();

    // Täytetään kaupungit valikkoon 

    if (cityFilter.options.length <= 1) {
      const cities = Array.from(new Set(restaurants.map(r => r.city)));
      cityFilter.innerHTML = '<option value="all">Kaikki</option>';
      cities.forEach(city => {
        const option = document.createElement("option");
        option.value = city;
        option.textContent = city;
        cityFilter.appendChild(option);
      });
    }

    renderRestaurants(restaurants);
 
  } catch (error) {
    restaurantList.textContent = "Ravintoloita ei voitu ladata.";
    console.error(error);
  }
  
}

// Näytetään ravintolat sivulla

function renderRestaurants(restaurants: Restaurant[]) {

  // Suodatetaan kaupungin mukaan

  const selectedCity = cityFilter.value;
  if (selectedCity !== "all") {
    restaurants = restaurants.filter(r => r.city === selectedCity);
  }

  restaurantList.innerHTML = ""; 

  restaurants.forEach(r => {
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
    menuDiv.style.display = "none"; 

    // Klikkaamalla ravintolan nimeä voi näyttää/piilottaa ruokalistan

    name.style.cursor = "pointer";
    name.addEventListener("click", () => {
      menuDiv.style.display = menuDiv.style.display === "none" ? "block" : "none";
    });

    const menuUrl = menuType === "day"
      ? `${baseUrl}/menus/daily/${r._id}`
      : `${baseUrl}/menus/weekly/${r._id}`;

    fetch(menuUrl)
      .then(res => res.json())
      .then(menu => {
        menuDiv.innerHTML = "";

        if (!menu.courses || menu.courses.length === 0) {
          menuDiv.textContent = "Ei ruokalistaa saatavilla.";
        } else {
          menu.courses.forEach((course: any) => {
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

// Käynnistetään lataus
loadRestaurants();
