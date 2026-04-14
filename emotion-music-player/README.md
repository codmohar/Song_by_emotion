# 🎵 Emotion Music Player

A full-stack application that detects human emotions through webcam using OpenCV and DeepFace, then plays music matching the detected emotion via YouTube integration.

## Features

- 📷 Real-time emotion detection via webcam
- 🎭 Supports 7 emotions: happy, sad, angry, fear, surprise, disgust, neutral
- 🎶 Automatic YouTube music playback based on detected emotion
- 🎨 Beautiful, responsive web interface
- 🆓 No premium account required - completely free

## Tech Stack

### Backend
- **Flask** - Python web framework
- **OpenCV** - Computer vision library
- **DeepFace** - Deep learning facial analysis
- **YouTube Data API** - Google API for video search
- **TensorFlow** - Machine learning framework

### Frontend
- **HTML5/CSS3** - Modern UI with gradients and animations
- **JavaScript (Vanilla)** - Webcam integration and YouTube embedded player

## Prerequisites

- Python 3.8 or higher
- Google Cloud account (for YouTube API key - free)

## Setup Instructions

### 1. Get YouTube API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable YouTube Data API v3
4. Go to Credentials → Create Credentials → API Key
5. Copy your API key

### 2. Clone and Setup the Project

```bash
cd emotion-music-player
```

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 4. Configure Environment Variables

```bash
# Copy the example env file
cp .env.example .env

# Edit .env and add your YouTube API key
# YOUTUBE_API_KEY=your_actual_youtube_api_key
```

### 5. Run the Application

```bash
# From the backend directory
python app.py
```

The application will start at `http://localhost:5000`

## Usage

1. **Open the App** - Navigate to `http://localhost:5000`
2. **Allow Camera Access** - Grant permission when prompted
3. **Capture Emotion** - Click "Capture Emotion" to analyze your facial expression
4. **Play Music** - Click "Play Music" to start YouTube playback based on your emotion

## Emotion to Music Mapping

| Emotion | Music Style |
|---------|-------------|
| Happy | Upbeat, party, feel-good |
| Sad | Melancholy, emotional, ballad |
| Angry | Rock, intense, aggressive |
| Fear | Calm, relaxing, peaceful |
| Surprise | Exciting, energetic |
| Disgust | Clean, fresh, uplifting |
| Neutral | Chill, background, focus |

## Troubleshooting

### Camera not working
- Ensure browser has camera permissions
- Check if another application is using the camera
- Try using a different browser (Chrome recommended)

### YouTube playback not working
- Verify your YouTube API key is correct
- Check that YouTube Data API v3 is enabled in Google Cloud Console
- Ensure you have internet connection

### Emotion detection errors
- Ensure good lighting conditions
- Face should be clearly visible in the camera frame
- First run may download emotion models (takes time)

## Project Structure

```
emotion-music-player/
├── backend/
│   ├── app.py              # Flask application
│   ├── requirements.txt    # Python dependencies
│   └── .env.example        # Environment variables template
├── frontend/
│   ├── index.html          # Main HTML page
│   ├── style.css           # Styling
│   └── script.js           # Frontend logic
└── README.md              # This file
```

## API Endpoints

- `GET /` - Serve the frontend
- `POST /detect_emotion` - Detect emotion from image
- `POST /play_music` - Search and return YouTube video based on emotion
- `GET /get_emotions_mapping` - Get emotion-to-music mapping

## License

MIT License - feel free to use this project for learning and development.

## Contributing

Contributions are welcome! Feel free to submit issues or pull requests.
