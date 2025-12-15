import { useState, useEffect } from 'react'
import {
  Grid,
  List,
  Search,
  Filter,
  ChevronDown,
  Play,
  FolderOpen,
  Trash2,
  ArrowRight,
  X,
  ChevronLeft,
  ChevronRight,
  Trash,
} from 'lucide-react'

/**
 * History tab component for viewing and managing generated outputs.
 */
export default function HistoryTab() {
  // View mode
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all') // 'all', 'generate', 'interpolate', 'upscale', 'pipeline'
  const [resolutionFilter, setResolutionFilter] = useState('all') // 'all', '480p', '720p', '1080p'
  const [sortBy, setSortBy] = useState('date-desc') // 'date-desc', 'date-asc'
  const [showFilterDropdown, setShowFilterDropdown] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // Preview modal
  const [previewOutput, setPreviewOutput] = useState(null)

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  // Loading state
  const [isLoading, setIsLoading] = useState(true)

  // Outputs data from API
  const [outputs, setOutputs] = useState([])

  // Fetch outputs from API on mount
  useEffect(() => {
    const fetchOutputs = async () => {
      try {
        setIsLoading(true)
        const response = await fetch('/api/outputs')
        if (response.ok) {
          const data = await response.json()
          // Transform API response to component format
          const transformedOutputs = data.outputs.map((output) => ({
            id: output.id,
            name: output.name,
            type: output.type || 'generate',
            resolution: output.resolution,
            fps: output.fps,
            duration: output.duration,
            size: output.size,
            thumbnail: null,
            path: `/api${output.path}`,
            createdAt: new Date(output.created_at),
          }))
          setOutputs(transformedOutputs)
        }
      } catch (err) {
        console.error('Failed to fetch outputs:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchOutputs()
  }, [])

  // Filter outputs
  const filteredOutputs = outputs
    .filter((output) => {
      // Search filter
      if (searchQuery && !output.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false
      }
      // Type filter
      if (typeFilter !== 'all' && output.type !== typeFilter) {
        return false
      }
      // Resolution filter
      if (resolutionFilter !== 'all' && output.resolution !== resolutionFilter) {
        return false
      }
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'date-desc') {
        return b.createdAt - a.createdAt
      }
      return a.createdAt - b.createdAt
    })

  // Pagination
  const totalPages = Math.ceil(filteredOutputs.length / itemsPerPage)
  const paginatedOutputs = filteredOutputs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  // Handle delete
  const handleDelete = (output) => {
    setDeleteConfirm(output)
  }

  const confirmDelete = async () => {
    if (deleteConfirm) {
      try {
        await fetch(`/api/outputs/${deleteConfirm.id}`, { method: 'DELETE' })
        setOutputs(outputs.filter((o) => o.id !== deleteConfirm.id))
      } catch (err) {
        console.error('Failed to delete output:', err)
      }
      setDeleteConfirm(null)
    }
  }

  // Handle "Use as Input"
  const handleUseAsInput = (output) => {
    // In real app, this would navigate to Post-Process tab and load the video
    console.log('Use as input:', output)
    // For now, just a placeholder
  }

  // Handle open folder
  const handleOpenFolder = async (output) => {
    try {
      await fetch(`/api/outputs/${output.id}/open-folder`, { method: 'POST' })
    } catch (err) {
      console.error('Failed to open folder:', err)
    }
  }

  // Handle clean cache
  const handleCleanCache = async () => {
    try {
      await fetch('/api/cache/clean', { method: 'POST' })
      // Show success notification
    } catch (err) {
      console.error('Failed to clean cache:', err)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="text"
                placeholder="Search outputs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="relative">
            <button
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-text-secondary hover:text-text-primary transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filters
              <ChevronDown className="w-4 h-4" />
            </button>
            {showFilterDropdown && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-bg-secondary border border-white/10 rounded-xl p-4 shadow-xl z-10">
                {/* Type Filter */}
                <div className="mb-4">
                  <label className="text-xs text-text-secondary mb-2 block">Type</label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-text-primary text-sm"
                  >
                    <option value="all">All Types</option>
                    <option value="generate">Generate</option>
                    <option value="interpolate">Interpolate</option>
                    <option value="upscale">Upscale</option>
                    <option value="pipeline">Pipeline</option>
                  </select>
                </div>

                {/* Resolution Filter */}
                <div className="mb-4">
                  <label className="text-xs text-text-secondary mb-2 block">Resolution</label>
                  <select
                    value={resolutionFilter}
                    onChange={(e) => setResolutionFilter(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-text-primary text-sm"
                  >
                    <option value="all">All Resolutions</option>
                    <option value="480p">480p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>

                {/* Sort */}
                <div>
                  <label className="text-xs text-text-secondary mb-2 block">Sort By</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-text-primary text-sm"
                  >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex gap-1 p-1 bg-white/5 rounded-lg">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-all ${
                viewMode === 'grid'
                  ? 'bg-white/10 text-white'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-all ${
                viewMode === 'list'
                  ? 'bg-white/10 text-white'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Clean Cache Button */}
          <button
            onClick={handleCleanCache}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <Trash className="w-4 h-4" />
            Clean Cache
          </button>
        </div>
      </div>

      {/* Outputs Grid/List */}
      {paginatedOutputs.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedOutputs.map((output) => (
              <div
                key={output.id}
                className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden hover:bg-white/[0.07] hover:scale-[1.01] transition-all duration-300 group"
              >
                {/* Thumbnail */}
                <div
                  className="aspect-video bg-white/5 relative cursor-pointer"
                  onClick={() => setPreviewOutput(output)}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Play className="w-12 h-12 text-white/50 group-hover:text-white/80 transition-colors" />
                  </div>
                  {/* Resolution Badge */}
                  <div className="absolute top-2 right-2 px-2 py-1 bg-white/10 rounded-md text-xs text-white">
                    {output.resolution}
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <h4 className="text-sm font-medium text-text-primary truncate mb-1">
                    {output.name}
                  </h4>
                  <p className="text-xs text-text-secondary mb-3">
                    {output.fps}fps • {output.duration} • {output.size}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUseAsInput(output)}
                      className="flex-1 text-xs py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-text-primary transition-colors flex items-center justify-center gap-1"
                    >
                      <ArrowRight className="w-3 h-3" />
                      Use as Input
                    </button>
                    <button
                      onClick={() => handleOpenFolder(output)}
                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-text-secondary hover:text-text-primary transition-colors"
                    >
                      <FolderOpen className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(output)}
                      className="p-1.5 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-xs text-text-secondary font-medium px-4 py-3">
                    Name
                  </th>
                  <th className="text-left text-xs text-text-secondary font-medium px-4 py-3">
                    Type
                  </th>
                  <th className="text-left text-xs text-text-secondary font-medium px-4 py-3">
                    Resolution
                  </th>
                  <th className="text-left text-xs text-text-secondary font-medium px-4 py-3">
                    FPS
                  </th>
                  <th className="text-left text-xs text-text-secondary font-medium px-4 py-3">
                    Duration
                  </th>
                  <th className="text-left text-xs text-text-secondary font-medium px-4 py-3">
                    Size
                  </th>
                  <th className="text-right text-xs text-text-secondary font-medium px-4 py-3">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedOutputs.map((output) => (
                  <tr
                    key={output.id}
                    className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setPreviewOutput(output)}
                        className="text-sm text-text-primary hover:text-indigo-400 transition-colors"
                      >
                        {output.name}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-1 bg-white/10 rounded-md text-text-secondary capitalize">
                        {output.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{output.resolution}</td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{output.fps}fps</td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{output.duration}</td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{output.size}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleUseAsInput(output)}
                          className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-text-secondary hover:text-text-primary transition-colors"
                          title="Use as Input"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenFolder(output)}
                          className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-text-secondary hover:text-text-primary transition-colors"
                          title="Open Folder"
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(output)}
                          className="p-1.5 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center">
          <p className="text-text-secondary">No outputs found. Generate some videos first!</p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="p-2 bg-white/5 border border-white/10 rounded-lg text-text-secondary hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-text-secondary">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="p-2 bg-white/5 border border-white/10 rounded-lg text-text-secondary hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Preview Modal */}
      {previewOutput && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setPreviewOutput(null)}
        >
          <div
            className="bg-bg-secondary border border-white/10 rounded-2xl max-w-4xl w-full mx-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 className="text-lg font-medium text-text-primary">{previewOutput.name}</h3>
              <button
                onClick={() => setPreviewOutput(null)}
                className="p-2 text-text-secondary hover:text-text-primary transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player */}
            <div className="aspect-video bg-black">
              <video
                src={previewOutput.path}
                controls
                autoPlay
                className="w-full h-full"
              >
                Your browser does not support the video tag.
              </video>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex gap-4 text-sm text-text-secondary">
                  <span>{previewOutput.resolution}</span>
                  <span>{previewOutput.fps}fps</span>
                  <span>{previewOutput.duration}</span>
                  <span>{previewOutput.size}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      handleUseAsInput(previewOutput)
                      setPreviewOutput(null)
                    }}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-text-primary text-sm transition-colors"
                  >
                    Use as Input
                  </button>
                  <button
                    onClick={() => handleOpenFolder(previewOutput)}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-text-primary text-sm transition-colors"
                  >
                    Open Folder
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-bg-secondary border border-white/10 rounded-2xl max-w-md w-full mx-4 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-medium text-text-primary mb-2">Delete Output</h3>
            <p className="text-text-secondary mb-6">
              Are you sure you want to delete "{deleteConfirm.name}"? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-text-primary text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white text-sm transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
