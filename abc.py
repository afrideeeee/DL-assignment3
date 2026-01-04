import cv2
import os
import numpy as np

# ---------------- CONFIG ----------------
DATASET_DIR = ""
OUTPUT_DIR = "frames"
NUM_FRAMES = 16
IMG_SIZE = (224, 224)

# ----------------------------------------

def extract_frames(video_path, output_folder):
    cap = cv2.VideoCapture(video_path)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    if total_frames < NUM_FRAMES:
        cap.release()
        return

    frame_indices = np.linspace(
        0, total_frames - 1, NUM_FRAMES, dtype=int
    )

    os.makedirs(output_folder, exist_ok=True)

    frame_id = 0
    saved = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        if frame_id in frame_indices:
            frame = cv2.resize(frame, IMG_SIZE)
            frame_name = f"frame_{saved:02d}.jpg"
            cv2.imwrite(os.path.join(output_folder, frame_name), frame)
            saved += 1

        frame_id += 1

    cap.release()


def process_split(split_name):
    split_path = os.path.join(DATASET_DIR, split_name)

    for class_name in os.listdir(split_path):
        class_path = os.path.join(split_path, class_name)

        for video in os.listdir(class_path):
            video_path = os.path.join(class_path, video)
            video_name = os.path.splitext(video)[0]

            output_folder = os.path.join(
                OUTPUT_DIR, split_name, class_name, video_name
            )

            extract_frames(video_path, output_folder)

    print(f"✅ Finished extracting frames for {split_name}")


# ----------- RUN FOR TRAIN & TEST ----------
process_split("train")
process_split("test")
