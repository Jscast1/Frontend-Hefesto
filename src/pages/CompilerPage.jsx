import { useState, useRef } from 'react'
import CompilerToolbar from '../components/Compiler/CompilerToolbar'
import { useCompiler } from '../context/CompilerContext'
import { useProjects } from '../context/ProjectsContext'
import { compileFiles } from '../services/compilerService'
import './CompilerPage.css'

function CompilerPage() {
  const [language, setLanguage] = useState('C++')
  const [isCompiling, setIsCompiling] = useState(false)
  const [output, setOutput] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const controllerRef = useRef(null)

  const { files, selectedFile, updateFileContent, addFiles } = useCompiler()
  const { saveProject } = useProjects()

  const handleCompile = async () => {
    if (files.length === 0) return

    const controller = new AbortController()
    controllerRef.current = controller

    setIsCompiling(true)
    setOutput(null)

    try {
      const result = await compileFiles(language, files, controller.signal)
      setOutput(result)
    } catch (err) {
      if (err.name === 'AbortError') {
        setOutput({ success: false, stdout: '', stderr: 'Compilación detenida por el usuario.', exitCode: 130 })
      } else {
        setOutput({ success: false, stdout: '', stderr: 'Error al compilar: ' + err.message, exitCode: 1 })
      }
    } finally {
      setIsCompiling(false)
      controllerRef.current = null
    }
  }

  const handleStop = () => {
    controllerRef.current?.abort()
  }

  const handleSaveToForge = async () => {
    if (files.length === 0) return
    const name = window.prompt('Nombre del proyecto:')
    if (!name) return

    setIsSaving(true)
    try {
      const filesData = files.map((item) => ({ path: item.file.name, content: item.content || '' }))
      await saveProject(name, filesData)
      window.alert('Proyecto guardado en "Tus Proyectos".')
    } catch (err) {
      window.alert(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="hf-compiler-page">
      <CompilerToolbar
        language={language}
        onLanguageChange={setLanguage}
        onFilesSelected={addFiles}
        onCompile={handleCompile}
        onStop={handleStop}
        isCompiling={isCompiling}
        onSaveProject={handleSaveToForge}
        isSaving={isSaving}
        hasFiles={files.length > 0}
      />

      <div className="hf-compiler-body">
        <section className="hf-compiler-panel hf-compiler-editor">
          <h2 className="hf-compiler-panel-title">
            {selectedFile ? selectedFile.file.name : 'Editor'}
          </h2>

          {!selectedFile && (
            <p className="hf-filelist-empty">
              Subí un archivo y seleccionalo en el historial (sidebar) para editarlo acá.
            </p>
          )}

          {selectedFile && !selectedFile.isEditable && (
            <p className="hf-filelist-empty">
              Este tipo de archivo ({selectedFile.label}) no se puede editar como texto.
            </p>
          )}

          {selectedFile && selectedFile.isEditable && (
            <textarea
              className="hf-code-editor"
              value={selectedFile.content}
              onChange={(e) => updateFileContent(selectedFile.id, e.target.value)}
              spellCheck={false}
            />
          )}
        </section>

        <section className="hf-compiler-panel hf-compiler-output">
          <h2 className="hf-compiler-panel-title">Consola</h2>
          {!output && !isCompiling && (
            <p className="hf-filelist-empty">El resultado de la compilación va a aparecer acá.</p>
          )}
          {isCompiling && <p className="hf-filelist-empty">Compilando…</p>}
          {output && (
            <pre className={`hf-compiler-console ${output.success ? '' : 'hf-compiler-console-error'}`}>
{output.stdout}
{output.stderr}
{'\n'}Exit code: {output.exitCode}
            </pre>
          )}
        </section>
      </div>
    </div>
  )
}

export default CompilerPage