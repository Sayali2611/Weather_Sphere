// ===== CONFIGURATION =====
const API_KEY = '6ed570ac911dad2a255e2965a53ced74'; // Your OpenWeather API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// ===== DOM ELEMENTS =====
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loadingElement = document.getElementById('loading');
const currentWeatherElement = document.getElementById('currentWeather');
const forecastSection = document.getElementById('forecastSection');
const forecastContainer = document.getElementById('forecastContainer');
const extraInfo = document.getElementById('extraInfo');
const extraInfoContainer = document.getElementById('extraInfoContainer');
const shareSection = document.getElementById('shareSection');
const shareBtn = document.getElementById('shareBtn');
const refreshBtn = document.getElementById('refreshBtn');
const cityTags = document.querySelectorAll('.city-tag');
const body = document.body;

// ===== STATE =====
let currentCity = '';

// ===== EVENT LISTENERS =====
searchBtn.addEventListener('click', handleSearch);
locationBtn.addEventListener('click', handleLocation);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});
shareBtn.addEventListener('click', shareWeather);
refreshBtn.addEventListener('click', () => {
    if (currentCity) fetchWeatherData(currentCity);
});

// Popular city tags
cityTags.forEach(tag => {
    tag.addEventListener('click', () => {
        cityInput.value = tag.dataset.city;
        handleSearch();
    });
});

// ===== SIMPLE FIXED EMOJIS =====
function getWeatherEmoji(weatherCondition, isDay = true) {
    const emojis = {
        'Clear': isDay ? '☀️' : '🌙',
        'Clouds': '☁️',
        'Rain': '🌧️',
        'Drizzle': '🌦️',
        'Thunderstorm': '⛈️',
        'Snow': '❄️',
        'Mist': '🌫️',
        'Fog': '🌫️',
        'Haze': '🌫️',
        'Smoke': '🌫️',      // Use haze/fog emoji
        'Dust': '🌫️',       // Use haze/fog emoji  
        'Sand': '🌫️',       // Use haze/fog emoji
        'Ash': '🌋',
        'Tornado': '🌪️'
    };
    
    return emojis[weatherCondition] || (isDay ? '🌤️' : '☁️');
}
function getWeatherIcon(weatherCondition) {
    const icons = {
        'Clear': 'sun',
        'Clouds': 'cloud',
        'Rain': 'cloud-rain',
        'Drizzle': 'cloud-rain',
        'Thunderstorm': 'bolt',
        'Snow': 'snowflake',
        'Mist': 'smog',
        'Smoke': 'smog',
        'Haze': 'smog',
        'Dust': 'smog',
        'Fog': 'smog',
        'Sand': 'smog',
        'Ash': 'smog',
        'Squall': 'wind',
        'Tornado': 'wind'
    };
    
    return icons[weatherCondition] || 'cloud';
}

// ===== MAIN FUNCTIONS =====
async function handleSearch() {
    const city = cityInput.value.trim();
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    currentCity = city;
    await fetchWeatherData(city);
}

async function handleLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    
    showLoading();
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            await fetchWeatherByCoords(latitude, longitude);
        },
        (error) => {
            hideLoading();
            showError('Unable to retrieve your location. Please enable location services.');
        }
    );
}

async function fetchWeatherData(city) {
    showLoading();
    hideWeatherData();
    
    try {
        // Fetch current weather
        const currentWeather = await fetch(
            `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
        );
        
        if (!currentWeather.ok) {
            throw new Error('City not found');
        }
        
        const currentData = await currentWeather.json();
        
        // Fetch 5-day forecast
        const forecast = await fetch(
            `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
        );
        
        if (!forecast.ok) {
            throw new Error('Forecast not available');
        }
        
        const forecastData = await forecast.json();
        
        // Update UI
        updateCurrentWeather(currentData);
        updateForecast(forecastData);
        updateExtraInfo(currentData);
        
        // Show all sections
        setTimeout(() => {
            hideLoading();
            showWeatherData();
        }, 500);
        
    } catch (error) {
        hideLoading();
        showError(error.message);
    }
}

async function fetchWeatherByCoords(lat, lon) {
    showLoading();
    hideWeatherData();
    
    try {
        const response = await fetch(
            `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        );
        
        if (!response.ok) throw new Error('Location not found');
        
        const data = await response.json();
        cityInput.value = data.name;
        currentCity = data.name;
        await fetchWeatherData(data.name);
        
    } catch (error) {
        hideLoading();
        showError('Unable to get weather for your location');
    }
}

// ===== UI UPDATE FUNCTIONS =====
function updateCurrentWeather(data) {
    const { name, sys, main, weather, wind, dt, visibility } = data;
    
    // Check if it's day or night
    const now = new Date(dt * 1000);
    const sunrise = new Date(sys.sunrise * 1000);
    const sunset = new Date(sys.sunset * 1000);
    const isDay = now >= sunrise && now <= sunset;
    
    // Format date and time
    const date = new Date(dt * 1000);
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    const formattedDate = date.toLocaleDateString('en-US', options);
    
    // Get weather emoji
    const weatherEmoji = getWeatherEmoji(weather[0].main, isDay);
    
    currentWeatherElement.innerHTML = `
        <div class="weather-header">
            <div class="location-info">
                <h2>${name}, ${sys.country}</h2>
                <p class="date-time">${formattedDate}</p>
            </div>
        </div>
        
        <div class="temp-display">
            <div class="temp-main">
                <img src="https://openweathermap.org/img/wn/${weather[0].icon}@4x.png" 
                     alt="${weather[0].description}" 
                     class="temp-icon">
                <div>
                    <div class="temp-value">${Math.round(main.temp)}<span class="temp-unit">°C</span></div>
                    <p class="weather-condition">
                        <span class="weather-emoji">${weatherEmoji}</span>
                        ${weather[0].description.charAt(0).toUpperCase() + weather[0].description.slice(1)}
                    </p>
                </div>
            </div>
            
            <div class="feels-like">
                <p>Feels Like</p>
                <div class="temp">${Math.round(main.feels_like)}°C</div>
                <p>${getFeelsLikeDescription(main.temp, main.feels_like)}</p>
            </div>
        </div>
    `;
}

function updateForecast(data) {
    // Group forecast by day (next 5 days)
    const dailyForecast = getDailyForecast(data.list);
    
    forecastContainer.innerHTML = '';
    
    dailyForecast.forEach(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        // Simple check for day/night (assume daytime for forecast)
        const hour = date.getHours();
        const isDay = hour >= 6 && hour < 18;
        const weatherEmoji = getWeatherEmoji(day.weather[0].main, isDay);
        
        const forecastDay = document.createElement('div');
        forecastDay.className = 'forecast-day';
        forecastDay.innerHTML = `
            <div class="day-name">${dayName}</div>
            <div class="date">${dateStr}</div>
            <div class="forecast-emoji">${weatherEmoji}</div>
            <div class="forecast-temp">${Math.round(day.main.temp)}°C</div>
            <div class="forecast-desc">${day.weather[0].description}</div>
        `;
        
        forecastContainer.appendChild(forecastDay);
    });
}

function updateExtraInfo(data) {
    const { main, wind, visibility, clouds, sys } = data;
    const sunrise = new Date(sys.sunrise * 1000).toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'});
    const sunset = new Date(sys.sunset * 1000).toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'});
    
    extraInfoContainer.innerHTML = `
        <div class="info-item">
            <div class="info-item-header">
                <span class="info-emoji">💧</span>
                <h3>Humidity</h3>
            </div>
            <div class="info-item-value">${main.humidity}%</div>
            <p class="info-item-desc">${getHumidityDescription(main.humidity)}</p>
        </div>
        
        <div class="info-item">
            <div class="info-item-header">
                <span class="info-emoji">💨</span>
                <h3>Wind Speed</h3>
            </div>
            <div class="info-item-value">${wind.speed} m/s</div>
            <p class="info-item-desc">${getWindDescription(wind.speed)}</p>
        </div>
        
        <div class="info-item">
            <div class="info-item-header">
                <span class="info-emoji">📊</span>
                <h3>Pressure</h3>
            </div>
            <div class="info-item-value">${main.pressure} hPa</div>
            <p class="info-item-desc">Atmospheric pressure</p>
        </div>
        
        <div class="info-item">
            <div class="info-item-header">
                <span class="info-emoji">👁️</span>
                <h3>Visibility</h3>
            </div>
            <div class="info-item-value">${(visibility / 1000).toFixed(1)} km</div>
            <p class="info-item-desc">${getVisibilityDescription(visibility)}</p>
        </div>
        
        <div class="info-item">
            <div class="info-item-header">
                <span class="info-emoji">🌅</span>
                <h3>Sunrise</h3>
            </div>
            <div class="info-item-value">${sunrise}</div>
            <p class="info-item-desc">Sunrise time</p>
        </div>
        
        <div class="info-item">
            <div class="info-item-header">
                <span class="info-emoji">🌇</span>
                <h3>Sunset</h3>
            </div>
            <div class="info-item-value">${sunset}</div>
            <p class="info-item-desc">Sunset time</p>
        </div>
    `;
}

// ===== HELPER FUNCTIONS =====
function getDailyForecast(forecastList) {
    const daily = [];
    const days = new Set();
    
    for (const item of forecastList) {
        const date = new Date(item.dt * 1000);
        const day = date.toDateString();
        
        if (!days.has(day) && days.size < 5) {
            days.add(day);
            daily.push(item);
        }
    }
    
    return daily;
}

function getFeelsLikeDescription(actualTemp, feelsLikeTemp) {
    const diff = feelsLikeTemp - actualTemp;
    
    if (diff > 3) return 'Feels warmer than actual';
    if (diff < -3) return 'Feels cooler than actual';
    return 'Feels similar to actual';
}

function getHumidityDescription(humidity) {
    if (humidity < 30) return 'Dry air';
    if (humidity < 50) return 'Comfortable';
    if (humidity < 70) return 'Moderate humidity';
    return 'High humidity';
}

function getWindDescription(speed) {
    if (speed < 0.5) return 'Calm';
    if (speed < 3.3) return 'Light breeze';
    if (speed < 7.9) return 'Gentle breeze';
    if (speed < 13.8) return 'Moderate breeze';
    return 'Strong wind';
}

function getVisibilityDescription(visibility) {
    if (visibility > 10000) return 'Excellent visibility';
    if (visibility > 5000) return 'Good visibility';
    if (visibility > 2000) return 'Moderate visibility';
    return 'Poor visibility';
}

function shareWeather() {
    if (!currentCity) return;
    
    const shareData = {
        title: `Weather in ${currentCity}`,
        text: `Check out the current weather in ${currentCity} on WeatherSphere!`,
        url: window.location.href
    };
    
    if (navigator.share) {
        navigator.share(shareData)
            .then(() => console.log('Shared successfully'))
            .catch(err => console.log('Error sharing:', err));
    } else {
        // Fallback: Copy to clipboard
        navigator.clipboard.writeText(shareData.text + ' ' + shareData.url)
            .then(() => {
                alert('Weather info copied to clipboard!');
            })
            .catch(err => {
                alert('Share URL: ' + window.location.href);
            });
    }
}

// ===== UI STATE MANAGEMENT =====
function showLoading() {
    loadingElement.classList.remove('hidden');
}

function hideLoading() {
    loadingElement.classList.add('hidden');
}

function showWeatherData() {
    currentWeatherElement.classList.remove('hidden');
    forecastSection.classList.remove('hidden');
    extraInfo.classList.remove('hidden');
    shareSection.classList.remove('hidden');
}

function hideWeatherData() {
    currentWeatherElement.classList.add('hidden');
    forecastSection.classList.add('hidden');
    extraInfo.classList.add('hidden');
    shareSection.classList.add('hidden');
}

function showError(message) {
    // Create error toast
    const toast = document.createElement('div');
    toast.className = 'error-toast';
    toast.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
        <button class="toast-close">&times;</button>
    `;
    
    document.body.appendChild(toast);
    
    // Close button
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.remove();
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.remove();
        }
    }, 5000);
}

// ===== INITIALIZATION =====
// Load default city on start
window.addEventListener('DOMContentLoaded', () => {
    // Add CSS for error toast animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        .toast-close {
            background: none;
            border: none;
            color: white;
            font-size: 20px;
            cursor: pointer;
            margin-left: 10px;
            padding: 0 5px;
        }
        
        .toast-close:hover {
            opacity: 0.8;
        }
    `;
    document.head.appendChild(style);
    
    // Start with a default city
    setTimeout(() => {
        cityInput.value = 'London';
        handleSearch();
    }, 1000);
});