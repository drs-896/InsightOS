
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

import { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'

import './App.css'

function App() {
  const [dataset, setDataset] = useState([])
  const [activePage, setActivePage] = useState('Dashboard')
  const [fileName, setFileName] = useState('')
  const [savedDatasets, setSavedDatasets] = useState(() => {
    try {
      const storedDatasets = localStorage.getItem('insightOS_datasets')
      return storedDatasets ? JSON.parse(storedDatasets) : []
    } catch {
      return []
    }
  })
  const [uploadError, setUploadError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState('')
  const [sortDirection, setSortDirection] = useState('asc')
  const [filterColumn, setFilterColumn] = useState('')
  const [filterValue, setFilterValue] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedAnalyticsColumn, setSelectedAnalyticsColumn] = useState('')
  const [comparisonCategory, setComparisonCategory] = useState('')
  const [comparisonMetric, setComparisonMetric] = useState('')
  const rowsPerPage = 10
  useEffect(() => {
    localStorage.setItem(
      'insightOS_datasets',
      JSON.stringify(savedDatasets)
    )
  }, [savedDatasets])
  const [emptyColumns, setEmptyColumns] = useState([])

  // UNIVERSAL DATA ENGINE

  const columns = dataset.length > 0
    ? Object.keys(dataset[0])
    : []

   const columnAnalysis = columns.map((column) => {
    const values = dataset
      .map((row) => row[column])
      .filter(
        (value) =>
          value !== null &&
          value !== undefined &&
          String(value).trim() !== ''
      )

    const filled = values.length
    const missing = dataset.length - filled

    if (filled === 0) {
      return {
        name: column,
        type: 'empty',
        filled,
        missing
      }
    }

    // DATE DETECTION

  const dateNameHint =
    /date|time|timestamp/i.test(column)

  const dateValues = values.filter((value) => {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return true
    }

    if (typeof value === 'number') {
      return false
    }

    const text = String(value).trim()

    const datePattern =
      /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$|^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/

    return (
      datePattern.test(text) &&
      !Number.isNaN(Date.parse(text))
    )
  })

const isDate =
  dateValues.length === filled &&
  dateValues.length > 0

    if (isDate) {
      return {
        name: column,
        type: 'date',
        filled,
        missing
      }
    }

    // IDENTIFIER DETECTION

  const uniqueValues = new Set(
    values.map((value) => String(value).trim())
  )

  const uniqueRatio = uniqueValues.size / filled

  const normalizedColumnName = column
    .toLowerCase()
    .replace(/[\s.-]+/g, '_')

  const idNameHint =
    /(^|_)(id|identifier|uuid|key|code|number|no)(_|$)/i.test(
      normalizedColumnName
    )

  const valuesLookLikeIds = values.every((value) =>
    /^[a-z]{0,5}[-_]?\d{2,}$/i.test(String(value).trim())
  )

  const isIdentifier =
    idNameHint ||
    (
      filled >= 5 &&
      uniqueRatio >= 0.95 &&
      valuesLookLikeIds
    )

  if (isIdentifier) {
    return {
      name: column,
      type: 'identifier',
      filled,
      missing
    }
  }
    // NUMERIC DETECTION

  const numericValues = values.filter((value) => {
    if (typeof value === 'number') {
      return Number.isFinite(value)
    }

    const text = String(value).trim()

    return (
      text !== '' &&
      Number.isFinite(Number(text))
    )
  })

  const numericRatio = numericValues.length / filled

  if (numericRatio >= 0.8 && numericValues.length > 0) {
    const numbers = numericValues.map(Number)

    const sortedNumbers = [...numbers].sort(
      (a, b) => a - b
    )

    const sum = numbers.reduce(
      (total, value) => total + value,
      0
    )

    const minimum = sortedNumbers[0]
    const maximum = sortedNumbers[sortedNumbers.length - 1]

    const average = sum / numbers.length

    const middle = Math.floor(sortedNumbers.length / 2)

    const median = sortedNumbers.length % 2 === 0
      ? (sortedNumbers[middle - 1] + sortedNumbers[middle]) / 2
      : sortedNumbers[middle]

    return {
      name: column,
      type: 'numeric',
      filled,
      missing,
      minimum,
      maximum,
      average: Number(average.toFixed(2)),
      median: Number(median.toFixed(2))
    }
  }
  // TEXT DETECTION

  const textNameHint =
    /name|description|comment|address|email|title|notes|message/i.test(column)

  const averageTextLength =
    values.reduce(
      (total, value) => total + String(value).length,
      0
    ) / filled

  const isText =
    textNameHint ||
    averageTextLength >= 40

  if (isText) {
    return {
      name: column,
      type: 'text',
      filled,
      missing
    }
  }
    // CATEGORICAL DETECTION

    return {
      name: column,
      type: 'categorical',
      filled,
      missing
    }
  })
  const selectedColumnAnalysis = columnAnalysis.find(
    (column) => column.name === selectedAnalyticsColumn
  )
  const selectedColumnValues = dataset.map(
    (row) => row[selectedAnalyticsColumn]
  )

  const selectedColumnUniqueValues = new Set(
    selectedColumnValues
      .filter((value) => value !== null && value !== undefined && value !== '')
      .map((value) => String(value))
  )
  const selectedColumnDistribution = Object.entries(
    selectedColumnValues.reduce((frequency, value) => {
      if (value !== null && value !== undefined && value !== '') {
        const key = String(value)
        frequency[key] = (frequency[key] || 0) + 1
      }

      return frequency
    }, {})
  )
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
    const comparisonResults = Object.entries(
  dataset.reduce((groups, row) => {
    const category = row[comparisonCategory]
    const metric = Number(row[comparisonMetric])

    if (
      category !== null &&
      category !== undefined &&
      category !== '' &&
      row[comparisonMetric] !== null &&
      row[comparisonMetric] !== undefined &&
      row[comparisonMetric] !== '' &&
      Number.isFinite(metric)
    ) {
      const key = String(category)

      if (!groups[key]) {
        groups[key] = {
          total: 0,
          count: 0
        }
      }

      groups[key].total += metric
      groups[key].count += 1
    }

    return groups
  }, {})
)
  .map(([category, values]) => ({
    category,
    average: values.total / values.count,
    count: values.count
  }))
  .sort((a, b) => b.average - a.average)

  // COLUMN CLASSIFICATION

  const numericColumns = columnAnalysis.filter(
    (column) => column.type === 'numeric'
  )

  const categoricalColumns = columnAnalysis.filter(
    (column) => column.type === 'categorical'
  )

  const dateColumns = columnAnalysis.filter(
    (column) => column.type === 'date'
  )

  const identifierColumns = columnAnalysis.filter(
    (column) => column.type === 'identifier'
  )

  const emptyTypeColumns = columnAnalysis.filter(
    (column) => column.type === 'empty'
  )

  const textColumns = columnAnalysis.filter(
    (column) => column.type === 'text'
  )

  const totalMissingValues = columnAnalysis.reduce(
    (total, column) => total + column.missing,
    0
  )
  // DUPLICATE RECORD DETECTION

  const uniqueRows = new Set(
    dataset.map((row) => JSON.stringify(row))
  )

  const totalDuplicateRecords = dataset.length - uniqueRows.size

  const duplicatePercentage = dataset.length > 0
    ? ((totalDuplicateRecords / dataset.length) * 100).toFixed(2)
    : 0

  // AUTOMATIC CHART DATA GENERATION

const automaticCharts = categoricalColumns.map((column) => {
  const counts = new Map()

  dataset.forEach((row) => {
    const value = String(row[column.name]).trim()

    if (value !== '') {
      counts.set(value, (counts.get(value) || 0) + 1)
    }
  })

  const chartData = Array.from(counts.entries())
    .map(([name, count]) => ({
      name,
      count
    }))
    .sort((a, b) => b.count - a.count)

    .slice(0, 8)

  return {
    title: `${column.name} Distribution`,
    data: chartData
  }
}).filter((chart) => chart.data.length > 1)

// AUTOMATIC NUMERIC CHART DATA GENERATION

const numericCharts = categoricalColumns.flatMap((categoryColumn) => {
  return numericColumns.map((numericColumn) => {
    const groups = new Map()

    dataset.forEach((row) => {
      const category = String(row[categoryColumn.name] ?? '').trim()
      const rawValue = row[numericColumn.name]

      if (category === '' || rawValue === '') return

      const value = Number(rawValue)

      if (!Number.isFinite(value)) return

      if (!groups.has(category)) {
        groups.set(category, {
          sum: 0,
          count: 0
        })
      }

      const group = groups.get(category)
      group.sum += value
      group.count += 1
    })

    const chartData = Array.from(groups.entries())
      .map(([name, group]) => ({
        name,
        average: Number((group.sum / group.count).toFixed(2))
      }))
      .sort((a, b) => b.average - a.average)
      .slice(0, 8)

    return {
      title: `Average ${numericColumn.name} by ${categoryColumn.name}`,
      data: chartData
    }
  })
}).filter((chart) => chart.data.length > 1)
  .slice(0, 6)


  // AUTOMATED DATA INSIGHTS

  const automaticInsights = []

  numericColumns.forEach((column) => {
    automaticInsights.push({
      title: `${column.name} — Average`,
      description: `The average value is ${column.average}.`,
      type: 'numeric'
    })

    automaticInsights.push({
      title: `${column.name} — Range`,
      description: `Values range from ${column.minimum} to ${column.maximum}.`,
      type: 'numeric'
    })

    automaticInsights.push({
      title: `${column.name} — Median`,
      description: `The median value is ${column.median}.`,
      type: 'numeric'
    })
  })

  if (totalMissingValues > 0) {
    automaticInsights.push({
      title: 'Missing Data Detected',
      description: `The dataset contains ${totalMissingValues} missing values.`,
      type: 'quality'
    })
  } else if (dataset.length > 0) {
    automaticInsights.push({
      title: 'Complete Dataset',
      description: 'No missing values were detected in the dataset.',
      type: 'quality'
    })
  }

  // COLUMN MISSING VALUE WARNINGS

  columnAnalysis.forEach((column) => {
    if (column.missing > 0 && column.filled + column.missing > 0) {
      const missingPercentage = (
        (column.missing / (column.filled + column.missing)) * 100
      ).toFixed(1)

      if (Number(missingPercentage) >= 20) {
        automaticInsights.push({
          title: `${column.name} — High Missing Data`,
          description: `${missingPercentage}% of values are missing (${column.missing} out of ${column.filled + column.missing} records).`,
          type: 'quality'
        })
      }
    }
  })


  // CATEGORY LEADER INSIGHTS

  automaticCharts.forEach((chart) => {
    const topCategory = chart.data[0]

    if (topCategory) {
      automaticInsights.push({
        title: `${chart.title} — Leading Category`,
        description: `${topCategory.name} has the highest number of records (${topCategory.count}).`,
        type: 'categorical'
      })
    }
  })

  numericCharts.forEach((chart) => {
    const topCategory = chart.data[0]

    if (topCategory) {
      automaticInsights.push({
        title: `${chart.title} — Highest Average`,
        description: `${topCategory.name} has the highest average value (${topCategory.average}).`,
        type: 'numeric'
      })
    }
  })

  // DATASET SEARCH

  const filteredDataset = dataset.filter((row) =>
    columns.some((column) =>
      String(row[column] ?? '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
  )


  // CATEGORY FILTERING

  const categoryFilteredDataset = filteredDataset.filter((row) => {
    if (!filterColumn || !filterValue) return true

    return String(row[filterColumn] ?? '') === filterValue
  })


  // DATASET SORTING

  const sortedDataset = [...categoryFilteredDataset].sort((a, b) => {
    if (!sortColumn) return 0

    const valueA = a[sortColumn]
    const valueB = b[sortColumn]

    const columnType = columnAnalysis.find(
      (column) => column.name === sortColumn
    )?.type

    let comparison = 0

    if (columnType === 'numeric') {
      comparison = Number(valueA) - Number(valueB)
    } else if (columnType === 'date') {
      comparison = new Date(valueA) - new Date(valueB)
    } else {
      comparison = String(valueA ?? '').localeCompare(
        String(valueB ?? ''),
        undefined,
        { numeric: true, sensitivity: 'base' }
      )
    }

    return sortDirection === 'asc' ? comparison : -comparison
  })
  // DATASET PAGINATION

  const totalPages = Math.ceil(sortedDataset.length / rowsPerPage)

  const startIndex = (currentPage - 1) * rowsPerPage

  const paginatedDataset = sortedDataset.slice(
    startIndex,
    startIndex + rowsPerPage
  )

  // UNIVERSAL OVERVIEW CALCULATIONS

  const totalRecords = dataset.length
  const totalColumns = columns.length
  const totalNumericColumns = numericColumns.length
  const totalCategoricalColumns = categoricalColumns.length
  const totalDateColumns = dateColumns.length
  const totalIdentifierColumns = identifierColumns.length
  const totalTextColumns = textColumns.length
  const totalEmptyColumns = emptyTypeColumns.length
  const totalCells = totalRecords * totalColumns

  const filledCells = columnAnalysis.reduce(
    (total, column) => total + column.filled,
    0
  )

  const dataCompleteness = totalCells > 0
    ? ((filledCells / totalCells) * 100).toFixed(1)
    : 0
  // DUPLICATE RECORD DETECTION

  
  // EXCEL AND CSV FILE UPLOAD

  const handleFileUpload = (event) => {
    const file = event.target.files[0]

    if (!file) return

    setUploadError('')

    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, {
          type: 'array',
          cellDates: true
        })

        const sheetName = workbook.SheetNames[0]

        if (!sheetName) {
          throw new Error('No worksheet found in this file.')
        }

        const worksheet = workbook.Sheets[sheetName]

        const rows = XLSX.utils.sheet_to_json(worksheet, {
          defval: ''
        })

        if (rows.length === 0) {
          throw new Error('The file contains no records.')
        }

        const uploadedColumns = Object.keys(rows[0])

        const completelyEmpty = uploadedColumns.filter(
          (column) =>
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
        setDataset(rows)
        setFileName(file.name)

        const newDataset = {
          id: Date.now(),
          name: file.name,
          data: rows,
          columns: uploadedColumns,
          records: rows.length,
          emptyColumns: completelyEmpty
        }

        setSavedDatasets((prev) => [...prev, newDataset])

        console.log('Dataset:', rows)
        console.log('Columns:', uploadedColumns)
        console.log('Empty Columns:', completelyEmpty)
      } catch (error) {
        setUploadError(error.message)
        setDataset([])
        setFileName('')
        setEmptyColumns([])
      }
    }

    reader.onerror = () => {
      setUploadError('Unable to read this file.')
    }

    reader.readAsArrayBuffer(file)
  }
  const handleOpenDataset = (savedDataset) => {
    setDataset(savedDataset.data)
    setFileName(savedDataset.name)
    setEmptyColumns(savedDataset.emptyColumns)
    setActivePage('Dashboard')

    setSearchTerm('')
    setSortColumn('')
    setSortDirection('asc')
    setFilterColumn('')
    setFilterValue('')
    setCurrentPage(1)
  }

  // DASHBOARD UI

  return (
    <div className="dashboard">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="logo">
          <div className="logo-icon">I</div>
          <h2>InsightOS</h2>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          <div
            className={`nav-item ${activePage === 'Dashboard' ? 'active' : ''}`}
            onClick={() => setActivePage('Dashboard')}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </div>

          <div
            className={`nav-item ${activePage === 'Datasets' ? 'active' : ''}`}
            onClick={() => setActivePage('Datasets')}
          >
            <Database size={19} />
            Datasets
          </div>

          <div
            className={`nav-item ${activePage === 'Analytics' ? 'active' : ''}`}
            onClick={() => setActivePage('Analytics')}
          >
            <ChartNoAxesCombined size={19} />
            Analytics
          </div>

          <div
            className={`nav-item ${activePage === 'Reports' ? 'active' : ''}`}
            onClick={() => setActivePage('Reports')}
          >
            <FileSpreadsheet size={19} />
            Reports
          </div>
        </nav>

        <div
          className={`sidebar-bottom ${activePage === 'Settings' ? 'active' : ''}`}
          onClick={() => setActivePage('Settings')}
        >
          <Settings size={19} />
          Settings
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">

          <div>
          <h2>{activePage}</h2>
          <p>
            {activePage === 'Dashboard'
              ? 'Welcome to your analytics workspace'
              : `Manage your ${activePage.toLowerCase()} workspace`}
          </p>
        </div>

          <div className="top-actions">
            <Search size={20} />
            <Bell size={20} />
            <div className="avatar">D</div>
          </div>

        </header>
        {activePage === 'Dashboard' && (
          <>

        {/* WELCOME SECTION */}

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

        {/* UPLOAD ERROR */}

        {uploadError && (
          <p className="quality-warning">{uploadError}</p>
        )}

        {/* UNIVERSAL DATA OVERVIEW */}

        {dataset.length > 0 && (

          <section className="overview-section">

            <div className="section-heading">
              <h2>Dataset Overview</h2>
              <p>Key statistics from your uploaded data</p>
            </div>

            <div className="overview-grid">

              <div className="overview-card">
                <span>Total Records</span>
                <h2>{totalRecords}</h2>
              </div>

              <div className="overview-card">
                <span>Total Columns</span>
                <h2>{totalColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Numeric Columns</span>
                <h2>{totalNumericColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Categorical Columns</span>
                <h2>{totalCategoricalColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Date Columns</span>
                <h2>{totalDateColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Identifier Columns</span>
                <h2>{totalIdentifierColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Text Columns</span>
                <h2>{totalTextColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Empty Columns</span>
                <h2>{totalEmptyColumns}</h2>
              </div>

              <div className="overview-card">
                <span>Missing Values</span>
                <h2>{totalMissingValues}</h2>
              </div>

              <div className="overview-card">
                <span>Data Completeness</span>
                <h2>{dataCompleteness}%</h2>
              </div>

              <div className="quality-item">
                <span>Duplicate Records</span>
                <h2>{totalDuplicateRecords}</h2>
                <small>{duplicatePercentage}% of total records</small>
              </div>

            </div>

          </section>

        )}

        {/* UNIVERSAL COLUMN ANALYSIS */}

        {dataset.length > 0 && (

          <section className="chart-section">

            <div className="section-heading">
              <h2>Column Intelligence</h2>
              <p>Automatically detected column types</p>
            </div>

            <div className="chart-card">

              <div className="quality-stats">

                <div className="quality-item">
                  <span>Numeric</span>
                  <h2>{numericColumns.length}</h2>
                </div>

                <div className="quality-item">
                  <span>Categorical</span>
                  <h2>{categoricalColumns.length}</h2>
                </div>

                <div className="quality-item">
                  <span>Date</span>
                  <h2>{dateColumns.length}</h2>
                </div>

                <div className="quality-item">
                  <span>Identifiers</span>
                  <h2>{identifierColumns.length}</h2>
                </div>

              </div>

              <div className="table-container">
                

                <table>

                  <thead>
                    <tr>
                      <th>Column Name</th>
                      <th>Detected Type</th>
                      <th>Filled Values</th>
                      <th>Missing Values</th>
                    </tr>
                  </thead>

                  <tbody>
                    {columnAnalysis.map((column) => (
                      <tr key={column.name}>
                        <td>{column.name}</td>
                        <td>{column.type}</td>
                        <td>{column.filled}</td>
                        <td>{column.missing}</td>
                      </tr>
                    ))}
                  </tbody>

                </table>
                <div className="pagination-controls">
                  <button
                    onClick={() => setCurrentPage((prev) => prev - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>

                  <span>
                    Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() => setCurrentPage((prev) => prev + 1)}
                    disabled={currentPage >= totalPages}
                  >
                    Next
                  </button>
                </div>

              </div>

            </div>

          </section>

        )}

        {/* AUTOMATED INSIGHTS */}

        {dataset.length > 0 && (
          <section className="data-section">

            <div className="data-header">
              <h2>Automated Data Insights</h2>
              <span>{automaticInsights.length} Insights Generated</span>
            </div>

            {automaticInsights.length > 0 ? (
              <div className="overview-grid">

                {automaticInsights.map((insight, index) => (
                  <div className="overview-card" key={index}>

                    <h3>{insight.title}</h3>

                    <p>{insight.description}</p>

                  </div>
                ))}

              </div>
            ) : (
              <p>No insights available for this dataset.</p>
            )}

          </section>
        )}

        
        {/* AUTOMATIC CHARTS */}

        {dataset.length > 0 && (
          <section className="data-section">

            <div className="data-header">
              <h2>Automatic Data Visualizations</h2>
              <span>
                {automaticCharts.length + numericCharts.length} Charts Generated
              </span>
            </div>

            {automaticCharts.length > 0 || numericCharts.length > 0 ? (
              <div className="overview-grid">

                {/* CATEGORICAL CHARTS */}

                {automaticCharts.map((chart, index) => (
                  <div className="overview-card chart-card" key={`category-${index}`}>

                    <h3>{chart.title}</h3>

                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart
                        data={chart.data}
                        barCategoryGap="25%"
                      >
                        <CartesianGrid
                          stroke="#343852"
                          strokeDasharray="3 5"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="name"
                          angle={-25}
                          textAnchor="end"
                          height={80}
                          interval={0}
                          tick={{ fill: '#a5abc5', fontSize: 11 }}
                          axisLine={{ stroke: '#454967' }}
                          tickLine={false}
                        />

                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: '#a5abc5', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />

                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#202540',
                            border: '1px solid #7655c9',
                            borderRadius: '10px',
                            color: '#ffffff'
                          }}
                          itemStyle={{ color: '#c4b5fd' }}
                          cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                        />

                        <Legend
                          wrapperStyle={{
                            color: '#cbd0e5',
                            fontSize: '12px'
                          }}
                        />

                        <Bar
                          dataKey="count"
                          name="Records"
                          fill="#8b5cf6"
                          radius={[8, 8, 0, 0]}
                          maxBarSize={55}
                        />
                      </BarChart>
                    </ResponsiveContainer>

                  </div>
                ))}

                {/* NUMERIC CHARTS */}

                {numericCharts.map((chart, index) => (
                  <div className="overview-card chart-card" key={`numeric-${index}`}>

                    <h3>{chart.title}</h3>

                    
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart
                        data={chart.data}
                        barCategoryGap="25%"
                      >
                        <CartesianGrid
                          stroke="#343852"
                          strokeDasharray="3 5"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="name"
                          angle={-25}
                          textAnchor="end"
                          height={80}
                          interval={0}
                          tick={{ fill: '#a5abc5', fontSize: 11 }}
                          axisLine={{ stroke: '#454967' }}
                          tickLine={false}
                        />

                        <YAxis
                          tick={{ fill: '#a5abc5', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />

                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#202540',
                            border: '1px solid #7655c9',
                            borderRadius: '10px',
                            color: '#ffffff'
                          }}
                          itemStyle={{ color: '#c4b5fd' }}
                          cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                        />

                        <Legend
                          wrapperStyle={{
                            color: '#cbd0e5',
                            fontSize: '12px'
                          }}
                        />

                        <Bar
                          dataKey="average"
                          name="Average"
                          fill="#8b5cf6"
                          radius={[8, 8, 0, 0]}
                          maxBarSize={55}
                        />
                      </BarChart>
                    </ResponsiveContainer>


                  </div>
                ))}

              </div>
            ) : (
              <p>No suitable data available for automatic charts.</p>
            )}

          </section>
        )}

        {/* DATASET PREVIEW */}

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

            {/* DATA QUALITY MONITOR */}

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
                  <h2>{totalColumns - emptyColumns.length}</h2>
                </div>

                <div className="quality-item">
                  <span>Empty Columns</span>
                  <h2>{emptyColumns.length}</h2>
                </div>

                <div className="quality-item">
                  <span>Data Completeness</span>
                  <h2>{dataCompleteness}%</h2>
                </div>

              </div>

              {emptyColumns.length > 0 && (

                <div className="quality-warning">
                  <strong>Empty Columns Detected</strong>
                  <p>{emptyColumns.join(', ')}</p>
                </div>

              )}
              {totalDuplicateRecords > 0 && (
                <div className="quality-warning">
                  <strong>Duplicate Records Detected</strong>
                  <p>
                    {totalDuplicateRecords} duplicate records found
                    ({duplicatePercentage}% of your dataset).
                  </p>
                </div>
              )}

            </div>

            {/* DATA TABLE */}

            <div className="table-container">
              <input
                type="text"
                className="table-search"
                placeholder="Search across all columns..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  setCurrentPage(1)
                }}
              />
              <div className="table-controls">
                <select
                  value={sortColumn}
                  onChange={(e) => {
                    setSortColumn(e.target.value)
                    setCurrentPage(1)
                  }}
                >
                  <option value="">Sort by column</option>
                  {columns.map((column) => (
                    <option key={column} value={column}>
                      {column}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => {
                    setSortDirection(
                      sortDirection === 'asc' ? 'desc' : 'asc'
                    )
                    setCurrentPage(1)
                  }}
                >
                  {sortDirection === 'asc' ? 'Ascending ↑' : 'Descending ↓'}
                </button>
                <select
                  value={filterColumn}
                  onChange={(e) => {
                    setFilterColumn(e.target.value)
                    setFilterValue('')
                    setCurrentPage(1)
                  }}
                >
                  <option value="">Filter by category</option>
                  {categoricalColumns.map((column) => (
                    <option key={column.name} value={column.name}>
                      {column.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterValue}
                  onChange={(e) => {
                    setFilterValue(e.target.value)
                    setCurrentPage(1)
                  }}
                  disabled={!filterColumn}
                >
                  <option value="">All values</option>
                  {filterColumn &&
                    [...new Set(
                      dataset.map((row) => String(row[filterColumn] ?? ''))
                    )]
                      .filter((value) => value.trim() !== '')
                      .sort()
                      .map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                </select>
              </div>
              <table>

                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>

                  {paginatedDataset.map((row, index) => (

                    <tr key={index}>

                      {columns.map((column) => (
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
              Showing {sortedDataset.length === 0 ? 0 : startIndex + 1}–
              {Math.min(startIndex + rowsPerPage, sortedDataset.length)} of {sortedDataset.length} matching records.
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
        </>
      )}

      {activePage === 'Datasets' && (
          <section className="data-section">

            <div className="data-header">
              <div>
                <h2>Your Datasets</h2>
                <p>View and manage your uploaded datasets.</p>
              </div>

              <span>{savedDatasets.length} Datasets</span>
            </div>

            {savedDatasets.length > 0 ? (
              <div className="overview-grid">

                {savedDatasets.map((savedDataset) => (
                  <div className="overview-card" key={savedDataset.id}>

                    <h3>{savedDataset.name}</h3>

                    <p>{savedDataset.records} Records</p>
                    <p>{savedDataset.columns.length} Columns</p>

                    <button
                      onClick={() => handleOpenDataset(savedDataset)}
                    >
                      Open Dataset
                    </button>

                    <button
                      onClick={() =>
                        setSavedDatasets((prev) =>
                          prev.filter((item) => item.id !== savedDataset.id)
                        )
                      }
                    >
                      Delete
                    </button>

                  </div>
                ))}

              </div>
            ) : (
              <div className="empty-state">
                <Database size={32} />
                <h2>No datasets uploaded yet</h2>
                <p>Upload a dataset from your Dashboard to get started.</p>

                <button onClick={() => setActivePage('Dashboard')}>
                  Go to Dashboard
                </button>
              </div>
            )}

          </section>
        )}  
        {activePage === 'Analytics' && (
          <section className="data-section">

            <div className="data-header">
              <div>
                <h2>Analytics Workspace</h2>
                <p>Explore your data in greater depth.</p>
              </div>
            </div>

            {dataset.length > 0 ? (
              <>
                <div className="analytics-card">
                  <h3>{fileName}</h3>
                  <p>{dataset.length} Records</p>
                  <p>Ready for deeper analysis.</p>
                </div>

                <div className="analytics-card">
                  <h3>Column Explorer</h3>
                  <p>Select a column to inspect its details.</p>

                  <select
                    value={selectedAnalyticsColumn}
                    onChange={(e) => setSelectedAnalyticsColumn(e.target.value)}
                  >
                    <option value="">Choose a column</option>

                    {columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </select>
                </div>
              
              {selectedColumnAnalysis && (
                <div className="analytics-card">
                  <h3>{selectedColumnAnalysis.name}</h3>

                  <p>Column Type: {selectedColumnAnalysis.type}</p>
                  <p>Filled Values: {selectedColumnAnalysis.filled}</p>
                  <p>Missing Values: {selectedColumnAnalysis.missing}</p>
                  <p>Unique Values: {selectedColumnUniqueValues.size}</p>

                  {selectedColumnAnalysis.type === 'numeric' && (
                    <>
                      <p>Minimum: {selectedColumnAnalysis.minimum}</p>
                      <p>Maximum: {selectedColumnAnalysis.maximum}</p>
                      <p>Average: {selectedColumnAnalysis.average}</p>
                      <p>Median: {selectedColumnAnalysis.median}</p>
                    </>
                  )}
                </div>
              )}
              {selectedColumnAnalysis && (
                  <div className="analytics-card">
                    <h3>Value Distribution</h3>
                    <p>Most frequent values in {selectedColumnAnalysis.name}</p>

                    {selectedColumnDistribution.length > 0 ? (
                      selectedColumnDistribution.slice(0, 10).map((item) => (
                        <div className="distribution-item" key={item.value}>
                          <span>{item.value}</span>
                          <strong>{item.count} occurrences</strong>
                        </div>
                      ))
                    ) : (
                      <p>No values available.</p>
                    )}
                  </div>
                )}
                <div className="analytics-card">
                  <h3>Advanced Comparisons</h3>
                  <p>Compare numerical averages across different categories.</p>

                  <label>Category Column</label>
                  <select
                    value={comparisonCategory}
                    onChange={(e) => setComparisonCategory(e.target.value)}
                  >
                    <option value="">Choose a category</option>
                    {columnAnalysis
                      .filter((column) => column.type === 'categorical')
                      .map((column) => (
                        <option key={column.name} value={column.name}>
                          {column.name}
                        </option>
                      ))}
                  </select>

                  <label>Numerical Column</label>
                  <select
                    value={comparisonMetric}
                    onChange={(e) => setComparisonMetric(e.target.value)}
                  >
                    <option value="">Choose a numerical column</option>
                    {columnAnalysis
                      .filter((column) => column.type === 'numeric')
                      .map((column) => (
                        <option key={column.name} value={column.name}>
                          {column.name}
                        </option>
                      ))}
                  </select>

                  {comparisonCategory && comparisonMetric && (
                    <div className="comparison-results">
                      <h4>Average {comparisonMetric} by {comparisonCategory}</h4>

                      {comparisonResults.length > 0 ? (
                        comparisonResults.map((item) => (
                          <div className="distribution-item" key={item.category}>
                            <span>{item.category}</span>
                            <strong>
                              {item.average.toFixed(2)} ({item.count} records)
                            </strong>
                          </div>
                        ))
                      ) : (
                        <p>No comparable data available.</p>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <ChartNoAxesCombined size={32} />
                <h2>No active dataset</h2>
                <p>Open a dataset from your Dashboard to begin analysis.</p>

                <button onClick={() => setActivePage('Dashboard')}>
                  Go to Dashboard
                </button>
              </div>
            )}

          </section>
        )}
      </main>

    </div>
  )
}

export default App