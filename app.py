
from flask import Flask, render_template, Response, jsonify
import cv2
import threading

app = Flask(__name__)

camera = None
camera_lock = threading.Lock()

people_count = 0
camera_status = "OFF"

# Load OpenCV Deep Learning Face Detector
MODEL_PATH = "models/res10_300x300_ssd_iter_140000.caffemodel"
CONFIG_PATH = "models/deploy.prototxt"

face_net = cv2.dnn.readNetFromCaffe(
    CONFIG_PATH,
    MODEL_PATH
)

print("Face detection model loaded successfully!")


def generate_frames():
    global camera, people_count, camera_status

    with camera_lock:
        if camera is None or not camera.isOpened():
            camera = cv2.VideoCapture(0, cv2.CAP_DSHOW)
            camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            camera.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        if not camera.isOpened():
            camera_status = "OFF"
            return

        camera_status = "LIVE"

    while True:
        with camera_lock:
            if camera is None or not camera.isOpened():
                break

            success, frame = camera.read()

        if not success:
            break

        height, width = frame.shape[:2]

        # Prepare image for DNN
        blob = cv2.dnn.blobFromImage(
            cv2.resize(frame, (300, 300)),
            1.0,
            (300, 300),
            (104.0, 177.0, 123.0)
        )

        face_net.setInput(blob)
        detections = face_net.forward()

        count = 0

        for i in range(detections.shape[2]):

            confidence = detections[0, 0, i, 2]

            # Ignore weak detections
            if confidence < 0.65:
                continue

            box = detections[0, 0, i, 3:7] * [
                width, height, width, height
            ]

            x1, y1, x2, y2 = box.astype("int")

            # Keep coordinates inside the frame
            x1 = max(0, x1)
            y1 = max(0, y1)
            x2 = min(width - 1, x2)
            y2 = min(height - 1, y2)

            if x2 <= x1 or y2 <= y1:
                continue

            count += 1

            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                (0, 255, 100),
                2
            )

            cv2.putText(
                frame,
                f"Face {confidence:.0%}",
                (x1, max(y1 - 10, 20)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 255, 100),
                2
            )

        people_count = count

        cv2.putText(
            frame,
            f"Faces Detected: {count}",
            (15, 35),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (0, 255, 100),
            2
        )

        success, buffer = cv2.imencode(
            ".jpg",
            frame,
            [cv2.IMWRITE_JPEG_QUALITY, 75]
        )

        if not success:
            continue

        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n"
            + buffer.tobytes()
            + b"\r\n"
        )


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/video_feed")
def video_feed():
    return Response(
        generate_frames(),
        mimetype="multipart/x-mixed-replace; boundary=frame"
    )


@app.route("/stats")
def stats():

    if people_count >= 10:
        level = "HIGH"
    elif people_count >= 4:
        level = "MODERATE"
    else:
        level = "LOW"

    return jsonify({
        "people": people_count,
        "status": level,
        "camera": camera_status
    })


@app.route("/stop_camera")
def stop_camera():
    global camera, camera_status, people_count

    with camera_lock:
        if camera is not None:
            camera.release()
            camera = None

        camera_status = "OFF"
        people_count = 0

    return jsonify({"message": "Camera stopped"})


if __name__ == "__main__":
    app.run(
        debug=False,
        threaded=True,
        use_reloader=False
    )
