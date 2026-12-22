
from datetime import datetime, timezone
from threading import Lock
from time import monotonic
from uuid import UUID


# In-memory progress storage.
_progress_records = {}

# Protect progress records from simultaneous updates.
_progress_lock = Lock()

# Remove finished records after 15 minutes.
PROGRESS_TTL = 900


def current_timestamp():

    return datetime.now(
        timezone.utc
    ).isoformat()


def validate_request_id(request_id):

    try:

        return str(UUID(request_id))

    except (ValueError, TypeError, AttributeError):

        raise ValueError(
            "Invalid progress request ID."
        )


def cleanup_expired_records():

    now = monotonic()

    expired_ids = [

        request_id

        for request_id, record
        in _progress_records.items()

        if record["status"] in [
            "completed",
            "failed"
        ]

        and now - record["_updatedAt"]
        > PROGRESS_TTL

    ]

    for request_id in expired_ids:

        del _progress_records[request_id]


def public_record(record):

    return {

        key: value

        for key, value in record.items()

        if not key.startswith("_")

    }


def create_progress(request_id, total_resumes):

    request_id = validate_request_id(
        request_id
    )

    if total_resumes < 1:

        raise ValueError(
            "At least one resume is required."
        )

    with _progress_lock:

        cleanup_expired_records()

        if request_id in _progress_records:

            raise ValueError(
                "Progress request ID already exists."
            )

        record = {

            "requestId": request_id,

            "status": "processing",

            "stage": "preparing",

            "totalResumes": total_resumes,

            "completedResumes": 0,

            "currentResume": 0,

            "progress": 0,

            "message":
                "Preparing resume analysis...",

            "createdAt": current_timestamp(),

            "updatedAt": current_timestamp(),

            "_updatedAt": monotonic()

        }

        _progress_records[request_id] = record

        return public_record(record)


def update_progress(

    request_id,

    stage=None,

    completed_resumes=None,

    current_resume=None,

    message=None

):

    with _progress_lock:

        record = _progress_records.get(
            request_id
        )

        if record is None:

            return None

        if record["status"] != "processing":

            return public_record(record)

        if stage is not None:

            record["stage"] = stage

        if completed_resumes is not None:

            record["completedResumes"] = max(

                record["completedResumes"],

                min(
                    completed_resumes,
                    record["totalResumes"]
                )

            )

        if current_resume is not None:

            record["currentResume"] = max(

                0,

                min(
                    current_resume,
                    record["totalResumes"]
                )

            )

        if message is not None:

            record["message"] = message

        record["progress"] = int(

            (
                record["completedResumes"]
                / record["totalResumes"]
            ) * 100

        )

        record["updatedAt"] = current_timestamp()

        record["_updatedAt"] = monotonic()

        return public_record(record)


def complete_progress(request_id):

    with _progress_lock:

        record = _progress_records.get(
            request_id
        )

        if record is None:

            return None

        if record["status"] != "processing":

            return public_record(record)

        record["status"] = "completed"

        record["stage"] = "completed"

        record["completedResumes"] = (
            record["totalResumes"]
        )

        record["currentResume"] = (
            record["totalResumes"]
        )

        record["progress"] = 100

        record["message"] = (
            "Ranking completed successfully."
        )

        record["updatedAt"] = current_timestamp()

        record["_updatedAt"] = monotonic()

        return public_record(record)


def fail_progress(request_id):

    with _progress_lock:

        record = _progress_records.get(
            request_id
        )

        if record is None:

            return None

        if record["status"] != "processing":

            return public_record(record)

        record["status"] = "failed"

        record["stage"] = "failed"

        record["message"] = (
            "Resume processing could not be completed."
        )

        record["updatedAt"] = current_timestamp()

        record["_updatedAt"] = monotonic()

        return public_record(record)


def get_progress(request_id):

    request_id = validate_request_id(
        request_id
    )

    with _progress_lock:

        cleanup_expired_records()

        record = _progress_records.get(
            request_id
        )

        if record is None:

            return None

        return public_record(record)
