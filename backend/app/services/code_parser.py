import os
import re
import json
from typing import Dict, Any, List, Tuple
from app.schemas.project import ProjectMetrics, ProjectTreeNode, DependencyNode

class CodeParserService:
    """Advanced codebase parser supporting 9 programming languages."""

    SUPPORTED_EXTENSIONS = {
        'python': ['.py'],
        'java': ['.java'],
        'javascript': ['.js', '.jsx', '.cjs', '.mjs'],
        'typescript': ['.ts', '.tsx'],
        'c': ['.c', '.h'],
        'cpp': ['.cpp', '.hpp', '.cc', '.cxx'],
        'csharp': ['.cs'],
        'php': ['.php'],
        'go': ['.go']
    }

    FRAMEWORK_SIGNATURES = {
        'react': ['react', 'react-dom'],
        'angular': ['@angular/core'],
        'vue': ['vue'],
        'fastapi': ['fastapi'],
        'django': ['django'],
        'flask': ['flask'],
        'spring-boot': ['spring-boot-starter'],
        'express': ['express'],
        'nest': ['@nestjs/core'],
        'laravel': ['laravel/framework'],
        'gin': ['github.com/gin-gonic/gin']
    }

    def __init__(self, project_path: str):
        self.project_path = project_path
        self.metrics = ProjectMetrics(
            total_files=0, total_folders=0, lines_of_code=0, classes=0,
            interfaces=0, functions=0, methods=0, imports=0, dependencies=0
        )
        self.tree: List[ProjectTreeNode] = []
        self.dependencies: List[DependencyNode] = []
        self.primary_language = "unknown"
        self.framework = None
        self.package_manager = None
        self.project_type = "Application"
        self.language_counts: Dict[str, int] = {}

    def parse(self) -> Dict[str, Any]:
        """Runs the complete analysis pipeline on the extracted project directory."""
        self._build_tree_and_count_files(self.project_path, self.tree)
        self._detect_primary_language()
        self._detect_dependencies_and_framework()
        self._detect_project_type()

        return {
            "primary_language": self.primary_language,
            "framework": self.framework,
            "package_manager": self.package_manager,
            "project_type": self.project_type,
            "metrics": self.metrics,
            "dependencies": self.dependencies,
            "tree": self.tree
        }

    def _build_tree_and_count_files(self, current_path: str, tree_node: List[ProjectTreeNode]):
        try:
            entries = sorted(os.scandir(current_path), key=lambda e: (not e.is_dir(), e.name.lower()))
        except PermissionError:
            return

        for entry in entries:
            if entry.is_dir(follow_symlinks=False):
                self.metrics.total_folders += 1
                node = ProjectTreeNode(name=entry.name, type="directory", children=[])
                tree_node.append(node)
                self._build_tree_and_count_files(entry.path, node.children)
            elif entry.is_file(follow_symlinks=False):
                self.metrics.total_files += 1
                size = entry.stat().st_size
                tree_node.append(ProjectTreeNode(name=entry.name, type="file", size=size))
                self._analyze_file(entry.path)

    def _analyze_file(self, file_path: str):
        ext = os.path.splitext(file_path)[1].lower()
        
        # Tally languages
        matched_lang = None
        for lang, exts in self.SUPPORTED_EXTENSIONS.items():
            if ext in exts:
                matched_lang = lang
                self.language_counts[lang] = self.language_counts.get(lang, 0) + 1
                break
                
        if not matched_lang:
            return

        # Basic regex-based metric extraction
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                lines = f.readlines()
                self.metrics.lines_of_code += len(lines)
                content = "".join(lines)
                
                if matched_lang == 'python':
                    self.metrics.classes += len(re.findall(r'^class\s+\w+', content, re.MULTILINE))
                    self.metrics.functions += len(re.findall(r'^def\s+\w+', content, re.MULTILINE))
                    self.metrics.methods += len(re.findall(r'^\s+def\s+\w+', content, re.MULTILINE))
                    self.metrics.imports += len(re.findall(r'^(?:import|from)\s+\w+', content, re.MULTILINE))
                elif matched_lang in ['javascript', 'typescript']:
                    self.metrics.classes += len(re.findall(r'\bclass\s+\w+', content))
                    self.metrics.interfaces += len(re.findall(r'\binterface\s+\w+', content))
                    self.metrics.functions += len(re.findall(r'\bfunction\s+\w+|\bconst\s+\w+\s*=\s*(?:async\s*)?(?:\([^)]*\)|[^=]*)\s*=>', content))
                    self.metrics.imports += len(re.findall(r'\bimport\s+.*?\s+from\s+[\'"]', content))
                elif matched_lang == 'java':
                    self.metrics.classes += len(re.findall(r'\bclass\s+\w+', content))
                    self.metrics.interfaces += len(re.findall(r'\binterface\s+\w+', content))
                    self.metrics.methods += len(re.findall(r'\b(?:public|private|protected)\s+[\w\<\>\[\]]+\s+\w+\s*\(', content))
                    self.metrics.imports += len(re.findall(r'^import\s+[\w\.]+;', content, re.MULTILINE))
                elif matched_lang in ['c', 'cpp']:
                    self.metrics.classes += len(re.findall(r'\bclass\s+\w+', content))
                    self.metrics.functions += len(re.findall(r'\b\w+\s+\w+\s*\([^)]*\)\s*\{', content))
                    self.metrics.imports += len(re.findall(r'^#include\s+[\<\"]', content, re.MULTILINE))
                elif matched_lang == 'csharp':
                    self.metrics.classes += len(re.findall(r'\bclass\s+\w+', content))
                    self.metrics.interfaces += len(re.findall(r'\binterface\s+\w+', content))
                    self.metrics.methods += len(re.findall(r'\b(?:public|private|protected|internal)\s+[\w\<\>\[\]]+\s+\w+\s*\(', content))
                    self.metrics.imports += len(re.findall(r'^using\s+[\w\.]+;', content, re.MULTILINE))
                elif matched_lang == 'php':
                    self.metrics.classes += len(re.findall(r'\bclass\s+\w+', content))
                    self.metrics.interfaces += len(re.findall(r'\binterface\s+\w+', content))
                    self.metrics.functions += len(re.findall(r'\bfunction\s+\w+', content))
                    self.metrics.imports += len(re.findall(r'^use\s+[\w\\]+;', content, re.MULTILINE))
                elif matched_lang == 'go':
                    self.metrics.interfaces += len(re.findall(r'\btype\s+\w+\s+interface', content))
                    self.metrics.functions += len(re.findall(r'^func\s+\w+', content, re.MULTILINE))
                    self.metrics.methods += len(re.findall(r'^func\s+\([^)]+\)\s+\w+', content, re.MULTILINE))
                    self.metrics.imports += len(re.findall(r'(?m)^import\s+(?:\([^)]*\)|"[^"]*")', content))
        except Exception:
            pass

    def _detect_primary_language(self):
        if self.language_counts:
            self.primary_language = max(self.language_counts, key=self.language_counts.get)

    def _detect_dependencies_and_framework(self):
        # Python
        req_path = os.path.join(self.project_path, 'requirements.txt')
        if os.path.exists(req_path):
            self.package_manager = "pip"
            with open(req_path, 'r', encoding='utf-8', errors='ignore') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#'):
                        name = re.split(r'[=><!~]+', line)[0].strip()
                        if name:
                            self.dependencies.append(DependencyNode(name=name, version="latest"))
                            self.metrics.dependencies += 1

        # JavaScript / TypeScript
        pkg_path = os.path.join(self.project_path, 'package.json')
        if os.path.exists(pkg_path):
            self.package_manager = "npm/yarn"
            try:
                with open(pkg_path, 'r', encoding='utf-8') as f:
                    pkg_data = json.load(f)
                    deps = {**pkg_data.get('dependencies', {}), **pkg_data.get('devDependencies', {})}
                    for name, ver in deps.items():
                        self.dependencies.append(DependencyNode(name=name, version=str(ver)))
                        self.metrics.dependencies += 1
            except Exception:
                pass

        # Java Maven
        pom_path = os.path.join(self.project_path, 'pom.xml')
        if os.path.exists(pom_path):
            self.package_manager = "maven"
            try:
                with open(pom_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                    deps = re.findall(r'<artifactId>([^<]+)</artifactId>', content)
                    for d in set(deps):
                        if d != 'project':
                            self.dependencies.append(DependencyNode(name=d, version="unknown"))
                            self.metrics.dependencies += 1
            except Exception:
                pass

        # Go Mod
        go_mod_path = os.path.join(self.project_path, 'go.mod')
        if os.path.exists(go_mod_path):
            self.package_manager = "go modules"
            try:
                with open(go_mod_path, 'r', encoding='utf-8', errors='ignore') as f:
                    for line in f:
                        if 'require' in line or (line.strip() and not line.startswith('//') and not line.startswith('module') and not line.startswith('go ')):
                            parts = line.strip().split()
                            if len(parts) >= 2 and parts[0] != 'require':
                                self.dependencies.append(DependencyNode(name=parts[0], version=parts[1]))
                                self.metrics.dependencies += 1
            except Exception:
                pass

        # PHP Composer
        composer_path = os.path.join(self.project_path, 'composer.json')
        if os.path.exists(composer_path):
            self.package_manager = "composer"
            try:
                with open(composer_path, 'r', encoding='utf-8') as f:
                    comp_data = json.load(f)
                    deps = {**comp_data.get('require', {}), **comp_data.get('require-dev', {})}
                    for name, ver in deps.items():
                        self.dependencies.append(DependencyNode(name=name, version=str(ver)))
                        self.metrics.dependencies += 1
            except Exception:
                pass

        # Detect Framework based on dependencies
        dep_names = {d.name.lower() for d in self.dependencies}
        for fw, sigs in self.FRAMEWORK_SIGNATURES.items():
            if any(sig.lower() in dep_names for sig in sigs):
                self.framework = fw
                break

    def _detect_project_type(self):
        if self.framework in ['react', 'vue', 'angular']:
            self.project_type = "Frontend Web App"
        elif self.framework in ['fastapi', 'django', 'flask', 'express', 'nest', 'spring-boot', 'laravel', 'gin']:
            self.project_type = "Backend API"
        elif self.metrics.classes > 0 and self.metrics.dependencies < 5:
            self.project_type = "Library"
        elif self.primary_language in ['c', 'cpp', 'go'] and self.metrics.dependencies < 3:
            self.project_type = "CLI Tool"
