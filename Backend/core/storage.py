import os
from whitenoise.storage import CompressedStaticFilesStorage, CompressedManifestStaticFilesStorage

class SafeCompressedStaticFilesStorage(CompressedStaticFilesStorage):
    """
    Custom WhiteNoise static files storage backend that skips missing files
    (such as missing source maps like bootstrap-theme.min.css.map in DRF)
    to prevent FileNotFoundError during collectstatic.
    """
    def post_process(self, paths, dry_run=False, **options):
        if dry_run:
            return
        
        existing_paths = {}
        for path, value in paths.items():
            try:
                full_path = self.path(path)
                if os.path.exists(full_path):
                    existing_paths[path] = value
            except Exception:
                continue

        yield from super().post_process(existing_paths, dry_run=dry_run, **options)


class SafeCompressedManifestStaticFilesStorage(CompressedManifestStaticFilesStorage):
    """
    Custom WhiteNoise manifest static files storage backend that skips missing files
    during collectstatic.
    """
    def post_process(self, paths, dry_run=False, **options):
        if dry_run:
            return

        existing_paths = {}
        for path, value in paths.items():
            try:
                full_path = self.path(path)
                if os.path.exists(full_path):
                    existing_paths[path] = value
            except Exception:
                continue

        yield from super().post_process(existing_paths, dry_run=dry_run, **options)
