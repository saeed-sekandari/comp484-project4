
/* =====================================================
   Project 4 - CSUN Campus Map Challenge
   Author: Saeed Sekandari

   Presentation Topics:
   #10 - Drawing Green and Red Overlays
   #11 - Game Flow and State
   ===================================================== */


/* =====================================================
   SECTION 1: CAMPUS LOCATIONS

   Each object represents a campus building.
   The bounds describe the geographical answer area.

   North and south represent latitude.
   East and west represent longitude.

   These initial boundaries must be verified on the map.
   ===================================================== */

const locations = [
    {
    // Required location assigned by the professor
    // Boundaries measured using Google Maps satellite view.
    name: "Santa Susana Hall",
    bounds: {
        north: 34.2378612179713,
        south: 34.23739999620894,
        east: -118.52921842460633,
        west: -118.5294115436554
    }
},
    {
    // University Library (D4)
    // Boundaries measured using Google Maps satellite view.
    name: "University Library",
    bounds: {
        north: 34.240388953847805,
        south: 34.23996322355543,
        east: -118.5286551607132,
        west: -118.53001772289277
    }
},
    {
    // Jacaranda Hall (E5)
    // Boundaries measured using Google Maps satellite view.
    name: "Jacaranda Hall",
    bounds: {
        north: 34.24190560051649,
        south: 34.24107189169461,
        east: -118.52835475330353,
        west: -118.52953492527008
    }
},
    {
    // Student Recreation Center (G4)
    // Boundaries measured using Google Maps satellite view.
    name: "Student Recreation Center",
    bounds: {
        north: 34.240628426191094,
        south: 34.239360101955654,
        east: -118.52468146228792,
        west: -118.52520717525483
    }
},
   {
    // Bookstein Hall (C5)
    // Boundaries measured using Google Maps satellite view.
    name: "Bookstein Hall",
    bounds: {
        north: 34.24229614925051,
        south: 34.24168417514363,
        east: -118.53002256679534,
        west: -118.53124565410613
    }
}
];


/* =====================================================
   SECTION 2: GAME STATE
   PRESENTATION TOPIC #11

   These variables store the current state of the game.
   ===================================================== */

// Stores the Google Maps object.
let map;

// Index of the current question.
// Arrays start at index 0, so 0 is the first question.
let currentQuestion = 0;

// Number of correctly answered questions.
let score = 0;

// Prevents additional answers after the game ends.
let gameOver = true;

// Stores rectangles so they can remain visible
// throughout the game and be removed during restart.
let rectangles = [];

// Timer variables.
let startTime = 0;
let elapsedTime = 0;
let timerInterval = null;

// Load previously saved records.
let highScore = readRecord("csunHighScore", 0);
let bestTime = readRecord("csunBestTime", null);


/* =====================================================
   SECTION 3: LOCAL STORAGE

   Save records even when the browser is refreshed.
   ===================================================== */

function readRecord(key, defaultValue) {
    try {
        const value = localStorage.getItem(key);

        return value === null ? defaultValue : Number(value);
    } catch (error) {
        return defaultValue;
    }
}

function saveRecord(key, value) {
    try {
        localStorage.setItem(key, String(value));
    } catch (error) {
        console.warn("Unable to save game record.", error);
    }
}


/* =====================================================
   SECTION 4: GOOGLE MAP INITIALIZATION
   ===================================================== */

function initMap() {

    // Create an actual Google Map centered on CSUN.
    map = new google.maps.Map(
        document.getElementById("map"),
        {
            center: {
                lat: 34.23985,
                lng: -118.52880
            },

            zoom: 17,
            minZoom: 17,
            maxZoom: 17,

            mapTypeId: "roadmap",

            // Required: disable panning and zooming.
            gestureHandling: "none",
            draggable: false,
            scrollwheel: false,
            disableDoubleClickZoom: true,
            keyboardShortcuts: false,

            // Remove unnecessary map controls.
            disableDefaultUI: true,
            zoomControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            mapTypeControl: false,
            rotateControl: false,

            // Prevent clickable points of interest.
            clickableIcons: false,

            // Hide labels so the answers are not revealed.
            styles: [
                {
                    featureType: "all",
                    elementType: "labels",
                    stylers: [
                        { visibility: "off" }
                    ]
                }
            ]
        }
    );

    // Listen for double-click events on the map.
    // event.latLng contains the selected coordinates.
    map.addListener("dblclick", function (event) {

        if (gameOver || !event.latLng) {
            return;
        }

        checkAnswer(event.latLng);
    });

    // Connect the restart button to the restart function.
    document.getElementById("restart-button")
        .addEventListener("click", restartGame);

    // Enable the restart button after initialization.
    document.getElementById("restart-button").disabled = false;

    // Start the game when the map becomes ready.
    google.maps.event.addListenerOnce(map, "idle", function () {
        restartGame();
    });
}


/* =====================================================
   SECTION 5: DISPLAY THE CURRENT QUESTION

   PRESENTATION TOPIC #11 - GAME FLOW AND STATE
   ===================================================== */

function showQuestion() {

    // The currentQuestion variable identifies which
    // location object should be displayed.
    const location = locations[currentQuestion];

    document.getElementById("question").textContent =
        `Question ${currentQuestion + 1}: Where is ${location.name}?`;

    document.getElementById("question-number").textContent =
        `${currentQuestion + 1} / ${locations.length}`;
}


/* =====================================================
   SECTION 6: CHECK THE PLAYER'S ANSWER

   PRESENTATION TOPIC #11 - GAME FLOW AND STATE

   This function controls the main game sequence:

   1. Check the selected coordinates.
   2. Determine whether the answer is correct.
   3. Update the score.
   4. Draw the correct location.
   5. Save the answer in the history.
   6. Advance to the next question.
   7. Finish the game after five questions.
   ===================================================== */

function checkAnswer(clickedPosition) {

    // Ignore clicks when the game is finished.
    if (gameOver || currentQuestion >= locations.length) {
        return;
    }

    // Retrieve the current building.
    const location = locations[currentQuestion];

    // Convert the building's boundaries into a
    // Google Maps LatLngBounds object.
    const buildingBounds =
        new google.maps.LatLngBounds(
            {
                lat: location.bounds.south,
                lng: location.bounds.west
            },
            {
                lat: location.bounds.north,
                lng: location.bounds.east
            }
        );

    // contains() returns true if the player's selected
    // coordinates are inside the correct building area.
    const isCorrect = buildingBounds.contains(clickedPosition);

    // Only increase the score for a correct answer.
    if (isCorrect) {
        score++;
    }

    // Draw the actual correct building location,
    // regardless of where the player clicked.
    drawRectangle(location.bounds, isCorrect);

    // Display feedback and preserve previous answers.
    displayFeedback(isCorrect);
    addAnswerHistory(location.name, isCorrect);

    // Advance the game state to the next question.
    currentQuestion++;

    // Update the score and progress bar.
    updateStatistics();

    // When all five questions are answered,
    // finish the game instead of showing another question.
    if (currentQuestion === locations.length) {
        finishGame();
    } else {
        showQuestion();
    }
}


/* =====================================================
   SECTION 7: DRAW GREEN AND RED OVERLAYS

   PRESENTATION TOPIC #10

   Google Maps Rectangle objects display the geographical
   area of each correct building.

   Correct answer   = Green rectangle.
   Incorrect answer = Red rectangle.

   The rectangle always uses the correct building's
   boundaries, not the player's clicked location.
   ===================================================== */

function drawRectangle(bounds, isCorrect) {

    // A conditional expression selects the rectangle color.
    const color = isCorrect ? "#008000" : "#FF0000";

    // Create a Google Maps Rectangle object.
    const rectangle = new google.maps.Rectangle({

        // Attach the rectangle to our existing map.
        map: map,

        // Set the geographical building boundaries.
        bounds: bounds,

        // strokeColor controls the outside border color.
        strokeColor: color,

        // strokeOpacity controls border transparency.
        // 1.0 means completely visible.
        strokeOpacity: 1.0,

        // strokeWeight controls the border thickness.
        strokeWeight: 3,

        // fillColor controls the rectangle's inside color.
        fillColor: color,

        // fillOpacity makes the rectangle transparent
        // so the building remains visible underneath.
        fillOpacity: 0.35,

        // Allow future double-clicks to pass through
        // the rectangle to the map underneath it.
        clickable: false,

        // Players cannot move or resize rectangles.
        draggable: false,
        editable: false
    });

    // Save the rectangle in an array.
    // This preserves previous correct and incorrect areas.
    rectangles.push(rectangle);

    // Extra functionality: animate the overlay.
    animateRectangle(rectangle);
}


/* =====================================================
   SECTION 8: RECTANGLE ANIMATION
   Extra functionality
   ===================================================== */

function animateRectangle(rectangle) {

    // Respect users who prefer reduced motion.
    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) {
        return;
    }

    rectangle.setOptions({
        fillOpacity: 0.65
    });

    // Return to normal transparency after a short flash.
    setTimeout(function () {
        rectangle.setOptions({
            fillOpacity: 0.35
        });
    }, 400);
}


/* =====================================================
   SECTION 9: ANSWER FEEDBACK AND HISTORY
   ===================================================== */

function displayFeedback(isCorrect) {

    const feedback = document.getElementById("feedback");

    if (isCorrect) {
        feedback.textContent = "Your answer is correct!";
        feedback.className = "correct";
    } else {
        feedback.textContent = "Sorry, wrong location!";
        feedback.className = "incorrect";
    }
}

function addAnswerHistory(buildingName, isCorrect) {

    const history = document.getElementById("answer-history");

    // Create a new element for each completed question.
    const answer = document.createElement("div");

    answer.className =
        isCorrect
            ? "answer-item correct"
            : "answer-item incorrect";

    answer.textContent =
        `${currentQuestion + 1}. ${buildingName} — ${
            isCorrect ? "Correct!" : "Incorrect!"
        }`;

    // Append instead of replacing, so previous answers
    // remain visible until the player restarts.
    history.appendChild(answer);
}


/* =====================================================
   SECTION 10: LIVE STATISTICS AND PROGRESS
   ===================================================== */

function updateStatistics() {

    document.getElementById("score").textContent =
        `${score} / ${locations.length}`;

    document.getElementById("high-score").textContent =
        `${highScore} / ${locations.length}`;

    // Calculate how much of the game is completed.
    const progress =
        (currentQuestion / locations.length) * 100;

    document.getElementById("progress-bar").style.width =
        `${progress}%`;
}


/* =====================================================
   SECTION 11: TIMER
   Extra functionality
   ===================================================== */

function startTimer() {

    // Prevent multiple timers from running simultaneously.
    clearInterval(timerInterval);

    startTime = Date.now();
    elapsedTime = 0;

    document.getElementById("timer").textContent = "00:00";

    timerInterval = setInterval(function () {

        elapsedTime =
            Math.floor((Date.now() - startTime) / 1000);

        document.getElementById("timer").textContent =
            formatTime(elapsedTime);

    }, 250);
}


// Convert seconds into minutes and seconds.
function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return String(minutes).padStart(2, "0") + ":" +
           String(remainingSeconds).padStart(2, "0");
}


/* =====================================================
   SECTION 12: END THE GAME

   PRESENTATION TOPIC #11 - GAME FLOW AND STATE

   This function is called only after the player has
   answered all five questions.

   It stops the timer, prevents additional answers,
   saves records, and displays the final results.
   ===================================================== */

function finishGame() {

    // Change the game state to finished.
    gameOver = true;

    // Stop the timer and calculate the final elapsed time.
    clearInterval(timerInterval);

    elapsedTime =
        Math.floor((Date.now() - startTime) / 1000);

    document.getElementById("timer").textContent =
        formatTime(elapsedTime);

    // Calculate the number of incorrect answers.
    const incorrectAnswers = locations.length - score;

    const percentage =
        Math.round((score / locations.length) * 100);

    // Save a new high score when necessary.
    if (score > highScore) {

        highScore = score;

        saveRecord("csunHighScore", highScore);
    }

    // Save the fastest time for a perfect game.
    if (score === locations.length) {

        if (bestTime === null || elapsedTime < bestTime) {

            bestTime = elapsedTime;

            saveRecord("csunBestTime", bestTime);
        }
    }

    document.getElementById("question").textContent =
        "All five questions completed!";

    document.getElementById("final-score").textContent =
        `${score} Correct, ${incorrectAnswers} Incorrect`;

    document.getElementById("final-percentage").textContent =
        `Final Percentage: ${percentage}%`;

    document.getElementById("final-time").textContent =
        `Completion Time: ${formatTime(elapsedTime)}`;

    document.getElementById("best-time").textContent =
        bestTime === null
            ? "Best Perfect Game Time: Not recorded yet"
            : `Best Perfect Game Time: ${formatTime(bestTime)}`;

    const message = document.getElementById("result-message");

    if (score === locations.length) {
        message.textContent = "Excellent! You know CSUN very well!";
    } else if (score >= 3) {
        message.textContent = "Great job! Keep exploring campus!";
    } else {
        message.textContent = "Keep practicing and try again!";
    }

    // Reveal the final results section.
    document.getElementById("results").hidden = false;

    updateStatistics();
}


/* =====================================================
   SECTION 13: RESTART THE GAME

   PRESENTATION TOPIC #11 - GAME FLOW AND STATE

   Reset temporary game state without deleting
   the player's permanent high score or best time.
   ===================================================== */

function restartGame() {

    // Remove every rectangle from the map.
    rectangles.forEach(function (rectangle) {
        rectangle.setMap(null);
    });

    // Empty the rectangle array.
    rectangles = [];

    // Reset all temporary game variables.
    currentQuestion = 0;
    score = 0;
    gameOver = false;

    // Remove previous answer history.
    document.getElementById("answer-history").innerHTML = "";

    // Clear previous feedback.
    const feedback = document.getElementById("feedback");
    feedback.textContent = "";
    feedback.className = "";

    // Hide the final results until the game ends again.
    document.getElementById("results").hidden = true;

    // Display the first question and reset statistics.
    showQuestion();
    updateStatistics();

    // Start a new timer.
    startTimer();
}


/* =====================================================
   SECTION 14: GOOGLE MAPS ERROR HANDLING
   ===================================================== */

window.gm_authFailure = function () {

    gameOver = true;

    clearInterval(timerInterval);

    document.getElementById("question").textContent =
        "Google Maps could not authenticate.";

    document.getElementById("feedback").textContent =
        "Please check the API key, billing, and API restrictions.";

    document.getElementById("feedback").className =
        "incorrect";

    document.getElementById("restart-button").disabled = true;
};


// Make initMap available to the Google Maps API callback
// defined at the bottom of index.html.
window.initMap = initMap;
