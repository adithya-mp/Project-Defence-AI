import os
from typing import List, Dict, Any, Set

# List of ignored folder/file prefixes or path segments
IGNORED_DIRS = {
    'node_modules', 'venv', '.git', 'dist', 'build', '.idea', '.vscode',
    '__pycache__', 'bower_components', 'target', 'out', 'bin', 'obj',
    'images', 'videos', 'assets/images', 'assets/videos', 'media'
}

IGNORED_FILES = {
    'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'poetry.lock',
    '.DS_Store', 'thumbs.db'
}

IGNORED_EXTENSIONS = {
    # Images & Media
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.webp', '.mp4', '.mp3',
    '.wav', '.avi', '.mov', '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
    # Compiled / Binary
    '.pyc', '.exe', '.dll', '.so', '.dylib', '.class', '.jar', '.war'
}

def is_ignored(path: str) -> bool:
    # Split path into parts to check directories
    parts = path.replace('\\', '/').split('/')
    
    # Check if any path segment matches ignored directories
    for part in parts:
        if part in IGNORED_DIRS:
            return True
            
    # Check file name
    file_name = parts[-1]
    if file_name in IGNORED_FILES:
        return True
        
    # Check file extension
    _, ext = os.path.splitext(file_name)
    if ext.lower() in IGNORED_EXTENSIONS:
        return True
        
    return False

def detect_tech_stack(files: List[str]) -> List[str]:
    stack = set()
    
    file_names = {os.path.basename(f) for f in files}
    
    # Check package.json for React/Node/JS
    if 'package.json' in file_names:
        stack.add("Node.js")
        stack.add("JavaScript")
        # We can also search in paths for React tags
        if any(f.endswith('.jsx') or f.endswith('.tsx') for f in files):
            stack.add("React")
            
    # Check requirements.txt, main.py, app.py for Python/FastAPI/Flask
    if 'requirements.txt' in file_names or 'Pipfile' in file_names or 'pyproject.toml' in file_names:
        stack.add("Python")
    if any(f.endswith('.py') for f in files):
        stack.add("Python")
        
    if 'main.py' in file_names or 'app.py' in file_names:
        # Check if they reference FastAPI or Flask (will check paths or just add generic)
        if any('fastapi' in f.lower() for f in files):
            stack.add("FastAPI")
        elif any('flask' in f.lower() for f in files):
            stack.add("Flask")
        else:
            stack.add("Python Backend")
            
    if 'pom.xml' in file_names:
        stack.add("Java")
        stack.add("Maven")
    if 'build.gradle' in file_names:
        stack.add("Java")
        stack.add("Gradle")
        
    if 'tailwind.config.js' in file_names or 'tailwind.config.ts' in file_names:
        stack.add("Tailwind CSS")
    if 'vite.config.js' in file_names or 'vite.config.ts' in file_names:
        stack.add("Vite")
    if 'next.config.js' in file_names or 'next.config.mjs' in file_names:
        stack.add("Next.js")
    if 'Dockerfile' in file_names or 'docker-compose.yml' in file_names:
        stack.add("Docker")
        
    if any(f.endswith('.sql') or 'schema.sql' in f for f in files):
        stack.add("SQL Database")
        
    return list(stack) if stack else ["Generic Project"]

def evaluate_file_importance(path: str) -> tuple[int, str]:
    """
    Returns (importance_score, reason) for a given file path.
    """
    name = os.path.basename(path).lower()
    
    # Exact Matches
    if name == 'readme.md':
        return 10, "Project documentation and setup guide"
    if name == 'package.json':
        return 8, "Node.js dependencies and project scripts"
    if name == 'requirements.txt':
        return 8, "Python package dependencies"
    if name in ('main.py', 'app.py', 'server.js', 'index.js'):
        return 9, "Core application entry point"
    if name in ('app.jsx', 'app.tsx'):
        return 8, "Frontend application router and component entry"
        
    # Path/Folder heuristics
    path_lower = path.lower()
    
    if 'route' in name or 'router' in name or 'routes/' in path_lower or 'routers/' in path_lower:
        return 7, "Defines API routes and request endpoints"
        
    if 'model' in name or 'models/' in path_lower:
        return 7, "Defines database tables and entity schemas"
        
    if 'database' in name or 'db' in name or 'database/' in path_lower:
        return 8, "Handles database connections and initializations"
        
    if 'service' in name or 'services/' in path_lower:
        return 7, "Encapsulates core business logic functions"
        
    if 'config' in name or 'config/' in path_lower or name.endswith('.config.js') or name.endswith('.config.json'):
        return 6, "Handles settings and environment configs"
        
    return 0, ""
