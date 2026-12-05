
import {
  LayoutDashboard,
  Database,
  ChartNoAxesCombined,
  FileSpreadsheet,
  Settings,
  Search,
  Bell,
  Upload,
  CheckCircle2
} from 'lucide-react'

import { useState } from 'react'
import * as XLSX from 'xlsx'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

import './App.css'

function App() {
  const [dataset, setDataset] = useState([])
  const [fileName, setFileName] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [emptyColumns, setEmptyColumns] = useState([])

  // STUDENT OVERVIEW CALCULATIONS

  const totalStudents = dataset.length

  const totalDepartments = new Set(
    dataset.map((student) => student.Department).filter(Boolean)
  ).size

  const totalSemesters = new Set(
    dataset.map((student) => student.Semester).filter(Boolean)
  ).size

  const validAges = dataset.filter(
    (student) => Number(student.Age) > 0
  )

  const averageAge = validAges.length
    ? (
        validAges.reduce(
          (total, student) => total + Number(student.Age),
          0
        ) / validAges.length
      ).toFixed(1)
    : 0

  // DEPARTMENT DISTRIBUTION CALCULATION

  const departmentData = Object.values(
    dataset.reduce((acc, student) => {
      const department = student.Department

      if (department) {
        acc[department] = acc[department] || {
          name: department,
          students: 0
        }

        acc[department].students += 1
      }

      return acc
    }, {})
  )

  // EXCEL FILE UPLOAD FUNCTION

  const handleFileUpload = (event) => {
    const file = event.target.files[0]

    if (!file) return

    setUploadError('')

    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, {
          type: 'array'
        })

        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]

        const rows = XLSX.utils.sheet_to_json(worksheet, {
          defval: ''
        })

        if (rows.length === 0) {
          throw new Error('The Excel file contains no records.')
        }

        const columns = Object.keys(rows[0])

        const completelyEmpty = columns.filter((column) =>
          rows.every((row) => {
            const value = row[column]

            return (
              value === null ||
              value === undefined ||
              String(value).trim() === ''
            )
          })
        )

        setEmptyColumns(completelyEmpty)

        console.log('Empty Columns:', completelyEmpty)

        console.log(
          'Usable Columns:',
          columns.filter(
            (column) => !completelyEmpty.includes(column)
          )
        )

        setDataset(rows)
        setFileName(file.name)

        console.log('Dataset:', rows)
        console.log('Columns:', Object.keys(rows[0]))
        console.log('First Record:', rows[0])
      } catch (error) {
        setUploadError(error.message)
        setDataset([])
        setFileName('')
      }
    }

    reader.onerror = () => {
      setUploadError('Unable to read this file.')
    }

    reader.readAsArrayBuffer(file)
  }

  // DASHBOARD UI

  return (
    <div className="dashboard">

      {/* Sidebar */}

      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">I</div>
          <h2>InsightOS</h2>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          <div className="nav-item active">
            <LayoutDashboard size={19} />
            Dashboard
          </div>

          <div className="nav-item">
            <Database size={19} />
            Datasets
          </div>

          <div className="nav-item">
            <ChartNoAxesCombined size={19} />
            Analytics
          </div>

          <div className="nav-item">
            <FileSpreadsheet size={19} />
            Reports
          </div>
        </nav>

        <div className="sidebar-bottom">
          <Settings size={19} />
          Settings
        </div>
      </aside>

      {/* Main Content */}

      <main className="main-content">

        {/* Topbar */}

        <header className="topbar">
          <div>
            <h2>Dashboard</h2>
            <p>Welcome to your analytics workspace</p>
          </div>

          <div className="top-actions">
            <Search size={20} />
            <Bell size={20} />
            <div className="avatar">D</div>
          </div>
        </header>

        {/* Welcome Section */}

        <section className="welcome-section">
          <div>
            <h1>Analytics Overview</h1>
            <p>Monitor, explore and understand your data.</p>
          </div>

          <label className="upload-button">
            <Upload size={17} />
            Upload Dataset

            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              hidden
            />
          </label>
        </section>

        {/* Upload Error */}

        {uploadError && (
          <p className="quality-warning">{uploadError}</p>
        )}

        {/* Student Overview */}

        {dataset.length > 0 && (
          <section className="overview-section">
            <div className="section-heading">
              <h2>Student Overview</h2>
              <p>Key statistics from your uploaded dataset</p>
            </div>

            <div className="overview-grid">
              <div className="overview-card">
                <span>Total Students</span>
                <h2>{totalStudents}</h2>
              </div>

              <div className="overview-card">
                <span>Departments</span>
                <h2>{totalDepartments}</h2>
              </div>

              <div className="overview-card">
                <span>Semesters</span>
                <h2>{totalSemesters}</h2>
              </div>

              <div className="overview-card">
                <span>Average Age</span>
                <h2>{averageAge}</h2>
              </div>
            </div>
          </section>
        )}

        {/* Department Distribution */}

        {dataset.length > 0 && (
          <section className="chart-section">
            <div className="section-heading">
              <h2>Department Distribution</h2>
              <p>Student count across departments</p>
            </div>

            <div className="chart-card">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={departmentData}
                    dataKey="students"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label
                  >
                    {departmentData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={['#8b5cf6', '#06b6d4', '#ec4899'][index % 3]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Dataset Preview */}

        {dataset.length > 0 ? (
          <section className="data-section">

            <div className="data-header">
              <div>
                <h2>Dataset Preview</h2>
                <p>{fileName}</p>
              </div>

              <div className="data-count">
                {dataset.length} Records
              </div>
            </div>

            {/* Dataset Summary */}

            <div className="data-summary">
              <div className="summary-card">
                <span>Total Records</span>
                <h2>{dataset.length}</h2>
              </div>

              <div className="summary-card">
                <span>Total Columns</span>
                <h2>{Object.keys(dataset[0]).length}</h2>
              </div>
            </div>

            {/* Data Quality Monitor */}

            <div className="quality-monitor">
              <div className="quality-header">
                <div>
                  <h3>Data Quality Monitor</h3>
                  <p>Overview of your dataset health</p>
                </div>

                <CheckCircle2 size={22} />
              </div>

              <div className="quality-stats">
                <div className="quality-item">
                  <span>Usable Columns</span>
                  <h2>
                    {Object.keys(dataset[0]).length - emptyColumns.length}
                  </h2>
                </div>

                <div className="quality-item">
                  <span>Empty Columns</span>
                  <h2>{emptyColumns.length}</h2>
                </div>

                <div className="quality-item">
                  <span>Data Completeness</span>
                  <h2>
                    {(
                      ((Object.keys(dataset[0]).length - emptyColumns.length) /
                        Object.keys(dataset[0]).length) *
                      100
                    ).toFixed(1)}%
                  </h2>
                </div>
              </div>

              {emptyColumns.length > 0 && (
                <div className="quality-warning">
                  <strong>Incomplete Data Detected</strong>
                  <p>These columns contain no data:</p>
                  <p>{emptyColumns.join(', ')}</p>
                </div>
              )}
            </div>

            {/* Data Table */}

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    {Object.keys(dataset[0]).map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {dataset.slice(0, 10).map((row, index) => (
                    <tr key={index}>
                      {Object.keys(dataset[0]).map((column) => (
                        <td key={column}>
                          {String(row[column] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="preview-note">
              Showing first {Math.min(dataset.length, 10)} of {dataset.length} records.
            </p>

          </section>
        ) : (
          <section className="empty-state">
            <div className="empty-icon">
              <Database size={32} />
            </div>

            <h2>Your analytics workspace is ready</h2>

            <p>
              Upload an Excel or CSV dataset to begin exploring
              your data.
            </p>
          </section>
        )}

      </main>
    </div>
  )
}

export default App
