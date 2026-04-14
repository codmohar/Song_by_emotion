from flask import Flask, render_template, request, jsonify, Response
from flask_cors import CORS
import cv2
import numpy as np
import base64
import os
import traceback
from deepface import DeepFace
from googleapiclient.discovery import build

app = Flask(
    __name__,
    template_folder='../frontend',
    static_folder='../frontend',
    static_url_path=''
)
CORS(app)

# YouTube API Configuration
YOUTUBE_API_KEY = os.environ.get('YOUTUBE_API_KEY', 'your_youtube_api_key')

# Emotion to playlist mapping
EMOTION_PLAYLISTS = {
    'happy': ['happy', 'upbeat', 'party', 'feel good'],
    'sad': ['sad', 'melancholy', 'emotional', 'ballad'],
    'angry': ['angry', 'rock', 'intense', 'aggressive'],
    'fear': ['calm', 'relaxing', 'peaceful', 'ambient'],
    'surprise': ['exciting', 'energetic', 'upbeat', 'surprise'],
    'disgust': ['clean', 'fresh', 'uplifting', 'positive'],
    'neutral': ['chill', 'background', 'focus', 'study']
}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/detect_emotion', methods=['POST'])
def detect_emotion():
    data = request.json
    image_data = data.get('image')
    
    if not image_data:
        return jsonify({'error': 'No image data provided'}), 400
    
    # Decode base64 image
    image_bytes = base64.b64decode(image_data.split(',')[1])
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    try:
        # Detect emotion using DeepFace
        result = DeepFace.analyze(img, actions=['emotion'], enforce_detection=False)
        
        if isinstance(result, list):
            result = result[0]
        
        dominant_emotion = result['dominant_emotion']
        # DeepFace can return NumPy scalar values which are not JSON serializable.
        emotions = {k: float(v) for k, v in result['emotion'].items()}
        
        return jsonify({
            'dominant_emotion': dominant_emotion,
            'emotions': emotions
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/play_music', methods=['POST'])
def play_music():
    data = request.json
    emotion = data.get('emotion')
    language = data.get('language', 'any')
    
    if not emotion:
        return jsonify({'error': 'Missing emotion'}), 400
    
    try:
        if not YOUTUBE_API_KEY or YOUTUBE_API_KEY == 'your_youtube_api_key':
            return jsonify({
                'error': 'YouTube API key is not configured. Set YOUTUBE_API_KEY in your environment.'
            }), 400

        # Get search terms for the emotion
        search_terms = EMOTION_PLAYLISTS.get(emotion.lower(), EMOTION_PLAYLISTS['neutral'])
        
        # Initialize YouTube API
        youtube = build('youtube', 'v3', developerKey=YOUTUBE_API_KEY)
        
        # Search for videos with optional language preference.
        language_query = '' if not language or language.lower() == 'any' else f" {language} "
        query = f"{search_terms[0]}{language_query}music"

        # Search for videos
        search_response = youtube.search().list(
            q=query,
            part='snippet',
            maxResults=5,
            type='video'
        ).execute()
        
        if not search_response.get('items'):
            return jsonify({'error': 'No videos found'}), 404
        
        # Get the first video
        video = search_response['items'][0]
        video_id = video['id']['videoId']
        video_title = video['snippet']['title']
        channel_title = video['snippet']['channelTitle']
        
        return jsonify({
            'success': True,
            'query': query,
            'video': {
                'video_id': video_id,
                'title': video_title,
                'channel': channel_title,
                'url': f"https://www.youtube.com/watch?v={video_id}"
            }
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/songs', methods=['GET'])
def get_songs():
    emotion = request.args.get('emotion')
    language = request.args.get('language', 'any')
    
    if not emotion:
        return jsonify({'error': 'Missing emotion parameter'}), 400
    
    try:
        # Get search terms for the emotion
        search_terms = EMOTION_PLAYLISTS.get(emotion.lower(), EMOTION_PLAYLISTS['neutral'])
        
        # Initialize YouTube API
        youtube = build('youtube', 'v3', developerKey=YOUTUBE_API_KEY)
        
        language_query = '' if not language or language.lower() == 'any' else f" {language} "
        query = f"{search_terms[0]}{language_query}music"

        # Search for videos
        search_response = youtube.search().list(
            q=query,
            part='snippet',
            maxResults=10,
            type='video'
        ).execute()
        
        if not search_response.get('items'):
            return jsonify({'error': 'No videos found'}), 404
        
        # Return all videos
        videos = []
        for item in search_response['items']:
            videos.append({
                'video_id': item['id']['videoId'],
                'title': item['snippet']['title'],
                'channel': item['snippet']['channelTitle'],
                'url': f"https://www.youtube.com/watch?v={item['id']['videoId']}"
            })
        
        return jsonify({
            'emotion': emotion,
            'language': language,
            'query': query,
            'count': len(videos),
            'videos': videos
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/get_emotions_mapping')
def get_emotions_mapping():
    return jsonify(EMOTION_PLAYLISTS)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
