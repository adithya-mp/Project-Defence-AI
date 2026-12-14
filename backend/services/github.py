import re
import json
import urllib.request
import urllib.error
from typing import Dict, Any, List, Tuple
from ..config import settings

class GitHubServiceError(Exception):
    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        self.message = message
        super().__init__(message)

def parse_github_url(url: str) -> Tuple[str, str]:
    """
    Extract owner and repo name from GitHub URL.
    Examples:
        https://github.com/owner/repo -> (owner, repo)
        git@github.com:owner/repo.git -> (owner, repo)
        owner/repo -> (owner, repo)
    """
    url = url.strip()
    
    # Try SSH format: git@github.com:owner/repo.git
    ssh_match = re.match(r'git@github\.com:([^/]+)/([^/.]+?)(?:\.git)?$', url)
    if ssh_match:
        return ssh_match.group(1), ssh_match.group(2)
        
    # Try HTTPS format: https://github.com/owner/repo.git or http://github.com/owner/repo
    https_match = re.match(r'https?://(?:www\.)?github\.com/([^/]+)/([^/.]+?)(?:\.git)?$', url)
    if https_match:
        return https_match.group(1), https_match.group(2)
        
    # Try flat owner/repo format
    flat_match = re.match(r'^([^/]+)/([^/]+)$', url)
    if flat_match:
        return flat_match.group(1), flat_match.group(2)
        
    raise GitHubServiceError(400, "Invalid GitHub repository URL format. Please use 'https://github.com/owner/repo'")

def make_github_request(url: str, raw: bool = False) -> Any:
    headers = {
        "User-Agent": "ProjectDefenseAI-Analyzer",
        "Accept": "application/vnd.github.v3+json"
    }
    
    if raw:
        headers["Accept"] = "application/vnd.github.raw"
        
    has_valid_token = False
    if settings.GITHUB_TOKEN:
        token_lower = settings.GITHUB_TOKEN.lower()
        placeholders = ["your", "placeholder", "token_here", "change_me"]
        if not any(p in token_lower for p in placeholders):
            has_valid_token = True

    if has_valid_token:
        headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"
        
    req = urllib.request.Request(url, headers=headers)
    
    try:
        with urllib.request.urlopen(req) as response:
            if raw:
                return response.read().decode('utf-8', errors='ignore')
            else:
                return json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        status = e.code
        try:
            err_data = json.loads(e.read().decode('utf-8'))
            detail = err_data.get("message", str(e))
        except Exception:
            detail = str(e)
            
        if status == 404:
            raise GitHubServiceError(404, "Repository not found or is private. If it is private, please configure a GITHUB_TOKEN on the backend.")
        elif status == 403 and "rate limit" in detail.lower():
            raise GitHubServiceError(403, "GitHub API rate limit exceeded. Please configure a GITHUB_TOKEN on the backend to increase limits.")
        else:
            raise GitHubServiceError(status, f"GitHub API error: {detail}")
    except Exception as e:
        raise GitHubServiceError(500, f"Failed to connect to GitHub API: {str(e)}")

def fetch_repo_meta(owner: str, repo: str) -> Dict[str, Any]:
    url = f"https://api.github.com/repos/{owner}/{repo}"
    return make_github_request(url)

def fetch_repo_tree(owner: str, repo: str, branch: str) -> List[Dict[str, Any]]:
    # 1. Resolve branch to get explicit tree SHA (avoids GitHub 504 Gateway Timeout on trees/{branch} resolution)
    tree_sha = branch
    try:
        branch_url = f"https://api.github.com/repos/{owner}/{repo}/branches/{branch}"
        branch_data = make_github_request(branch_url)
        resolved_sha = branch_data.get("commit", {}).get("commit", {}).get("tree", {}).get("sha")
        if resolved_sha:
            tree_sha = resolved_sha
    except Exception as e:
        print(f"Failed to resolve branch {branch} tree SHA: {e}. Falling back to branch name.")

    url = f"https://api.github.com/repos/{owner}/{repo}/git/trees/{tree_sha}?recursive=1"
    data = make_github_request(url)
    return data.get("tree", [])

def fetch_readme(owner: str, repo: str) -> str:
    url = f"https://api.github.com/repos/{owner}/{repo}/readme"
    try:
        return make_github_request(url, raw=True)
    except GitHubServiceError as e:
        if e.status_code == 404:
            return ""  # Readme not found is not a fatal error
        raise e
