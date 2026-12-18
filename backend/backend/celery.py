import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

app = Celery('backend')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()

# উদাহরণ: প্রতিদিন রাত ২:০০ টায় অটোমেটিক Night Audit টাস্ক চলবে
app.conf.beat_schedule = {
    'nightly-hotel-audit': {
        'task': 'apps.pos_finance.tasks.run_night_audit',
        'schedule': crontab(hour=2, minute=0),
    },
}