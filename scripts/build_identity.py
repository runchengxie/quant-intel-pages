"""Compatibility entry point for build.identity."""

if __package__:
    from .build.identity import main
else:
    from build.identity import main

if __name__ == "__main__":
    main()
