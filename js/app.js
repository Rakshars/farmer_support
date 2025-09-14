// Global variables to store loaded data
let cropsData = {};
let locationsData = {};
let rulesData = {};
let pestsData = {};

// Initialize the application when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadAllData();
    updateLastUpdatedTime();
});

// Load all JSON data when page loads
async function loadAllData() {
    try {
        showLoading(true);
        
        // Load all JSON files
        const [crops, locations, rules, pests] = await Promise.all([
            loadCropsData(),
            loadJSON('data/weather/locations.json'),
            loadJSON('data/rules/advisory-rules.json'),
            loadJSON('data/pests/pest-database.json')
        ]);
        
        // Store data globally
        cropsData = crops;
        locationsData = locations;
        rulesData = rules;
        pestsData = pests;
        
        // Populate dropdowns
        populateLocationDropdown();
        populateCropDropdown();
        
        // Hide loading, show main content
        showLoading(false);
        document.getElementById('main-content').classList.remove('hidden');
        
        console.log('✅ All data loaded successfully');
        
    } catch (error) {
        showError('Failed to load data files. Please check that all JSON files are in the correct folders and try refreshing the page.');
        console.error('❌ Data loading error:', error);
    }
}

// Generic function to load JSON files
async function loadJSON(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        console.log(`✅ Loaded: ${url}`);
        return data;
    } catch (error) {
        console.error(`❌ Failed to load ${url}:`, error);
        throw error;
    }
}

// Load all crop data files
async function loadCropsData() {
    const crops = {};
    const cropFiles = ['rice', 'banana', 'brinjal'];
    
    for (const crop of cropFiles) {
        try {
            const data = await loadJSON(`data/crops/${crop}.json`);
            crops[crop] = data;
        } catch (error) {
            console.error(`❌ Failed to load ${crop} data:`, error);
            // Continue loading other crops even if one fails
        }
    }
    return crops;
}

// Show/hide loading spinner
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.remove('hidden');
    } else {
        loading.classList.add('hidden');
    }
}

// Populate location dropdown
function populateLocationDropdown() {
    const locationSelect = document.getElementById('location');
    locationSelect.innerHTML = '<option value="">Select Location...</option>';
    
    if (locationsData && locationsData.locations) {
        Object.keys(locationsData.locations).forEach(locationKey => {
            const location = locationsData.locations[locationKey];
            const option = document.createElement('option');
            option.value = locationKey;
            option.textContent = `${location.name}, ${location.state}`;
            locationSelect.appendChild(option);
        });
    }
}

// Populate crop dropdown
function populateCropDropdown() {
    const cropSelect = document.getElementById('crop');
    cropSelect.innerHTML = '<option value="">Select Crop...</option>';
    
    Object.keys(cropsData).forEach(cropKey => {
        const crop = cropsData[cropKey];
        const option = document.createElement('option');
        option.value = cropKey;
        option.textContent = crop.crop_name.charAt(0).toUpperCase() + crop.crop_name.slice(1);
        cropSelect.appendChild(option);
    });
}

// Show error message
function showError(message) {
    const errorContainer = document.getElementById('error-container');
    errorContainer.innerHTML = `<div class="error-msg">⚠️ ${message}</div>`;
    errorContainer.classList.remove('hidden');
    showLoading(false);
}

// Update last updated time
function updateLastUpdatedTime() {
    const now = new Date();
    const timeString = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();
    const element = document.getElementById('last-updated');
    if (element) {
        element.textContent = timeString;
    }
}

// Main function to get advice
function getAdvice() {
    const location = document.getElementById('location').value;
    const crop = document.getElementById('crop').value;
    const stage = document.getElementById('stage').value;
    const activity = document.getElementById('activity').value;
    
    // Validation
    if (!location) {
        showError('Please select a location.');
        return;
    }
    
    if (!crop) {
        showError('Please select a crop.');
        return;
    }
    
    if (!stage) {
        showError('Please select a growth stage.');
        return;
    }
    
    if (!activity) {
        showError('Please select a planned activity.');
        return;
    }
    
    try {
        const weather = locationsData.locations[location].mock_weather;
        const cropInfo = cropsData[crop];
        const context = { weather, crop, stage, activity, location };
        
        // Display weather information
        displayWeather(location, weather);
        
        // Display crop stage information
        displayCropInfo(cropInfo, stage);
        
        // Get and display advice
        const advice = getApplicableAdvice(context, cropInfo);
        displayAdvice(advice);
        
        // Display pest alerts
        displayPestAlerts(crop, context);
        
        // Show results with animation
        const results = document.getElementById('results');
        results.classList.remove('hidden');
        results.classList.add('fade-in');
        
        // Scroll to results
        results.scrollIntoView({ behavior: 'smooth', block: 'start' });
        
        console.log('✅ Advisory generated successfully');
        
    } catch (error) {
        console.error('❌ Error generating advice:', error);
        showError('Error generating advice. Please try again.');
    }
}

// Display weather information
function displayWeather(location, weather) {
    const locationInfo = locationsData.locations[location];
    const weatherGrid = document.getElementById('weather-grid');
    
    weatherGrid.innerHTML = `
        <div class="weather-item">
            <div>${weather.temperature}°C</div>
            <div>Temperature</div>
        </div>
        <div class="weather-item">
            <div>${weather.humidity}%</div>
            <div>Humidity</div>
        </div>
        <div class="weather-item">
            <div>${weather.rainfall_probability}%</div>
            <div>Rain Chance</div>
        </div>
        <div class="weather-item">
            <div>${weather.wind_speed} km/h</div>
            <div>Wind Speed</div>
        </div>
        <div class="weather-item">
            <div>${weather.condition}</div>
            <div>Condition</div>
        </div>
        <div class="weather-item">
            <div>UV ${weather.uv_index}</div>
            <div>UV Index</div>
        </div>
    `;
    
    document.getElementById('weather-info').querySelector('h3').textContent = 
        `🌤️ Current Weather - ${locationInfo.name}`;
}

// Display crop stage information
function displayCropInfo(cropInfo, stage) {
    const stageInfo = cropInfo.growth_stages[stage];
    const stageDetails = document.getElementById('stage-details');
    
    if (!stageInfo) {
        stageDetails.innerHTML = '<p>⚠️ No specific information available for this growth stage.</p>';
        return;
    }
    
    const activitiesHtml = stageInfo.activities ? 
        `<h4>📋 ${stage.charAt(0).toUpperCase() + stage.slice(1)} Stage Activities</h4>
         <ul>${stageInfo.activities.map(activity => `<li>${activity}</li>`).join('')}</ul>` : '';
    
    const fertilizerHtml = stageInfo.fertilizer ? 
        `<h4>🌱 Fertilizer Recommendations</h4><p>${stageInfo.fertilizer}</p>` : '';
    
    const waterHtml = stageInfo.water_requirement ? 
        `<h4>💧 Water Requirements</h4><p>${stageInfo.water_requirement}</p>` : '';
    
    const durationHtml = stageInfo.days ? 
        `<h4>⏱️ Duration</h4><p>Days ${stageInfo.days}</p>` : 
        (stageInfo.months ? `<h4>⏱️ Duration</h4><p>Months ${stageInfo.months}</p>` : '');
    
    stageDetails.innerHTML = activitiesHtml + fertilizerHtml + waterHtml + durationHtml;
    
    document.getElementById('crop-info').querySelector('h3').textContent = 
        `🌱 ${cropInfo.crop_name.charAt(0).toUpperCase() + cropInfo.crop_name.slice(1)} - ${stage.charAt(0).toUpperCase() + stage.slice(1)} Stage`;
}

// Get applicable advice based on rules
function getApplicableAdvice(context, cropInfo) {
    const applicableAdvice = [];
    
    // Check weather and activity based rules
    if (rulesData && rulesData.rules) {
        rulesData.rules.forEach(rule => {
            if (isRuleApplicable(rule, context)) {
                applicableAdvice.push({
                    advice: rule.advice,
                    priority: rule.priority,
                    category: rule.category,
                    rule_id: rule.rule_id
                });
            }
        });
    }
    
    // Add crop-specific problems if relevant
    if (cropInfo.common_problems) {
        cropInfo.common_problems.forEach(problem => {
            if (shouldShowProblemAlert(problem, context)) {
                applicableAdvice.push({
                    advice: `🔍 Watch out for ${problem.problem}: ${problem.symptoms}. Solution: ${problem.solution}`,
                    priority: "medium",
                    category: "pest_disease"
                });
            }
        });
    }
    
    // Sort by priority
    const priorityOrder = { urgent: 3, medium: 2, low: 1 };
    return applicableAdvice.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
}

// Check if a rule is applicable
function isRuleApplicable(rule, context) {
    const conditions = rule.condition;
    
    // Check if rule applies to current crop
    if (rule.applicable_crops && !rule.applicable_crops.includes(context.crop)) {
        return false;
    }
    
    // Check weather conditions
    if (conditions.rainfall_probability) {
        const threshold = parseFloat(conditions.rainfall_probability.replace('>', '').replace('<', ''));
        const operator = conditions.rainfall_probability.includes('>') ? '>' : '<';
        if (operator === '>' && context.weather.rainfall_probability <= threshold) return false;
        if (operator === '<' && context.weather.rainfall_probability >= threshold) return false;
    }
    
    if (conditions.temperature) {
        const threshold = parseFloat(conditions.temperature.replace('>', '').replace('<', ''));
        const operator = conditions.temperature.includes('>') ? '>' : '<';
        if (operator === '>' && context.weather.temperature <= threshold) return false;
        if (operator === '<' && context.weather.temperature >= threshold) return false;
    }
    
    if (conditions.humidity) {
        const threshold = parseFloat(conditions.humidity.replace('>', '').replace('<', ''));
        const operator = conditions.humidity.includes('>') ? '>' : '<';
        if (operator === '>' && context.weather.humidity <= threshold) return false;
        if (operator === '<' && context.weather.humidity >= threshold) return false;
    }
    
    if (conditions.wind_speed) {
        const threshold = parseFloat(conditions.wind_speed.replace('>', '').replace('<', ''));
        const operator = conditions.wind_speed.includes('>') ? '>' : '<';
        if (operator === '>' && context.weather.wind_speed <= threshold) return false;
        if (operator === '<' && context.weather.wind_speed >= threshold) return false;
    }
    
    // Check activity conditions
    if (conditions.activity && conditions.activity !== context.activity) {
        return false;
    }
    
    // Check crop and stage conditions
    if (conditions.crop && conditions.crop !== context.crop) {
        return false;
    }
    
    if (conditions.stage && conditions.stage !== context.stage) {
        return false;
    }
    
    return true;
}

// Check if pest/disease problem alert should be shown
function shouldShowProblemAlert(problem, context) {
    // Show alerts based on weather conditions favorable to the pest/disease
    const problemName = problem.problem.toLowerCase();
    
    // High humidity conditions
    if ((problemName.includes('blast') || problemName.includes('blight')) && 
        context.weather.humidity > 80) {
        return true;
    }
    
    // Flowering stage specific pests
    if ((problemName.includes('borer') || problemName.includes('fruit')) && 
        context.stage === 'flowering') {
        return true;
    }
    
    // Moisture loving pests
    if ((problemName.includes('nematode') || problemName.includes('root rot')) && 
        context.weather.humidity > 75) {
        return true;
    }
    
    // Temperature based conditions
    if (problemName.includes('aphid') && context.weather.temperature > 25 && context.weather.temperature < 30) {
        return true;
    }
    
    // Random chance for demonstration (remove in production)
    return Math.random() > 0.7;
}

// Display advice cards
function displayAdvice(adviceList) {
    const adviceContainer = document.getElementById('advice-cards');
    const summaryContainer = document.getElementById('advice-summary');
    
    if (adviceList.length === 0) {
        adviceContainer.innerHTML = `
            <div class="advice-card low">
                <span class="priority-badge low">Good</span>
                <p>✅ No urgent issues detected! Current conditions are favorable for your planned activities. Continue with regular crop monitoring and care.</p>
            </div>
        `;
        summaryContainer.innerHTML = '✅ All systems green! No immediate concerns detected.';
        return;
    }
    
    // Create summary
    const urgentCount = adviceList.filter(item => item.priority === 'urgent').length;
    const mediumCount = adviceList.filter(item => item.priority === 'medium').length;
    const lowCount = adviceList.filter(item => item.priority === 'low').length;
    
    let summaryText = `📊 Found ${adviceList.length} recommendations: `;
    if (urgentCount > 0) summaryText += `${urgentCount} urgent, `;
    if (mediumCount > 0) summaryText += `${mediumCount} medium priority, `;
    if (lowCount > 0) summaryText += `${lowCount} informational`;
    
    summaryContainer.innerHTML = summaryText;
    
    // Display advice cards
    adviceContainer.innerHTML = adviceList.map((item, index) => `
        <div class="advice-card ${item.priority}" style="animation-delay: ${index * 0.1}s">
            <span class="priority-badge ${item.priority}">${item.priority}</span>
            <p>${item.advice}</p>
        </div>
    `).join('');
}

// Display pest alerts
function displayPestAlerts(crop, context) {
    const pestAlertsContainer = document.getElementById('pest-alerts');
    const pestCardsContainer = document.getElementById('pest-cards');
    
    if (!pestsData || !pestsData.common_pests) {
        pestAlertsContainer.classList.add('hidden');
        return;
    }
    
    // Filter pests relevant to current crop
    const relevantPests = pestsData.common_pests.filter(pest => 
        pest.affected_crops.includes(context.crop) && 
        isPestConditionsFavorable(pest, context)
    );
    
    if (relevantPests.length === 0) {
        pestAlertsContainer.classList.add('hidden');
        return;
    }
    
    pestAlertsContainer.classList.remove('hidden');
    
    pestCardsContainer.innerHTML = relevantPests.map(pest => `
        <div class="pest-card">
            <h4>🐛 ${pest.pest_name}</h4>
            <p><strong>Scientific Name:</strong> ${pest.scientific_name}</p>
            <p><strong>Identification:</strong> ${pest.identification.appearance}</p>
            <p><strong>Damage Symptoms:</strong> ${pest.identification.damage_symptoms}</p>
            <p><strong>Management:</strong></p>
            <ul style="margin-left: 20px; margin-top: 5px;">
                ${pest.management.chemical ? pest.management.chemical.map(method => `<li>Chemical: ${method}</li>`).join('') : ''}
                ${pest.management.biological ? pest.management.biological.map(method => `<li>Biological: ${method}</li>`).join('') : ''}
                ${pest.management.cultural ? pest.management.cultural.map(method => `<li>Cultural: ${method}</li>`).join('') : ''}
            </ul>
            <p><strong>Economic Threshold:</strong> ${pest.economic_threshold}</p>
        </div>
    `).join('');
}

// Check if pest conditions are favorable
function isPestConditionsFavorable(pest, context) {
    const conditions = pest.favorable_conditions;
    
    // Check temperature range
    if (conditions.temperature) {
        const tempRange = conditions.temperature.replace('°C', '').split('-');
        if (tempRange.length === 2) {
            const minTemp = parseInt(tempRange[0]);
            const maxTemp = parseInt(tempRange[1]);
            if (context.weather.temperature < minTemp || context.weather.temperature > maxTemp) {
                return false;
            }
        }
    }
    
    // Check humidity
    if (conditions.humidity && conditions.humidity.includes('>')) {
        const threshold = parseInt(conditions.humidity.replace('>', '').replace('%', ''));
        if (context.weather.humidity <= threshold) {
            return false;
        }
    }
    
    // Check season (simplified - in real app, you'd check actual dates)
    if (conditions.season) {
        const season = conditions.season.toLowerCase();
        if (season.includes('monsoon') && context.weather.rainfall_probability < 50) {
            return false;
        }
        if (season.includes('dry') && context.weather.rainfall_probability > 30) {
            return false;
        }
    }
    
    return true;
}

// Utility function to capitalize first letter
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Add event listeners for form validation
document.addEventListener('DOMContentLoaded', function() {
    // Add change listeners to form inputs
    const inputs = ['location', 'crop', 'stage', 'activity'];
    inputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('change', validateForm);
        }
    });
});

// Validate form and enable/disable button
function validateForm() {
    const location = document.getElementById('location').value;
    const crop = document.getElementById('crop').value;
    const stage = document.getElementById('stage').value;
    const activity = document.getElementById('activity').value;
    
    const button = document.getElementById('adviceBtn');
    const isValid = location && crop && stage && activity;
    
    if (button) {
        button.disabled = !isValid;
        if (isValid) {
            button.classList.remove('disabled');
        } else {
            button.classList.add('disabled');
        }
    }
}

// Export functions for testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        loadJSON,
        isRuleApplicable,
        shouldShowProblemAlert,
        isPestConditionsFavorable
    };
}