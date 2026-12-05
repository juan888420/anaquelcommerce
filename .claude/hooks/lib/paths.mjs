import path from 'node:path';

// Resolves the edited file to a project-relative path with forward slashes.
// Returns relPath = null when the file is outside the project or the payload has no file_path.
export function toProjectPath(input) {
  const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || '.');
  const filePath = input.tool_input?.file_path;
  if (!filePath) return { projectDir, relPath: null };

  const rel = path.relative(projectDir, path.resolve(input.cwd || projectDir, filePath));
  if (rel.startsWith('..') || path.isAbsolute(rel)) return { projectDir, relPath: null };
  return { projectDir, relPath: rel.split(path.sep).join('/') };
}
