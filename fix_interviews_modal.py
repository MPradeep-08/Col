filepath = r'c:\Users\ELCOT\Desktop\HR\frontend\src\pages\HRInterviews.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Build the replacement block (lines 200-239 in 1-indexed = indices 199-238 in 0-indexed)
new_modal_lines = [
    "                <div className=\"space-y-4\">\n",
    "                  <div className=\"space-y-1\">\n",
    "                    <label className=\"text-xs font-bold text-slate-500 uppercase\">Candidate <span className=\"text-red-500\">*</span></label>\n",
    "                    <select\n",
    "                      className=\"w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl\"\n",
    "                      value={formData.candidate_id}\n",
    "                      onChange={e => { setFormData({...formData, candidate_id: e.target.value}); setScheduleError('') }}\n",
    "                    >\n",
    "                      <option value=\"\">Select Candidate</option>\n",
    "                      {candidates?.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}\n",
    "                    </select>\n",
    "                  </div>\n",
    "                  <div className=\"space-y-1\">\n",
    "                    <label className=\"text-xs font-bold text-slate-500 uppercase\">Position</label>\n",
    "                    <select\n",
    "                      className=\"w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl\"\n",
    "                      value={formData.job_id}\n",
    "                      onChange={e => setFormData({...formData, job_id: e.target.value})}\n",
    "                    >\n",
    "                      <option value=\"\">Select Job (optional)</option>\n",
    "                      {jobs?.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}\n",
    "                    </select>\n",
    "                  </div>\n",
    "                  <div className=\"space-y-1\">\n",
    "                    <label className=\"text-xs font-bold text-slate-500 uppercase\">Date <span className=\"text-red-500\">*</span></label>\n",
    "                    <input\n",
    "                      type=\"date\"\n",
    "                      className=\"w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl\"\n",
    "                      min={new Date().toISOString().split('T')[0]}\n",
    "                      value={formData.scheduled_at ? formData.scheduled_at.split('T')[0] : ''}\n",
    "                      onChange={e => {\n",
    "                        const date = e.target.value;\n",
    "                        setFormData({...formData, scheduled_at: date ? `${date}T10:00:00` : ''})\n",
    "                        setScheduleError('')\n",
    "                      }}\n",
    "                    />\n",
    "                  </div>\n",
    "                </div>\n",
    "                {/* Inline validation error */}\n",
    "                {scheduleError && (\n",
    "                  <div className=\"flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm font-medium text-red-600\">\n",
    "                    <AlertCircle size={16} />\n",
    "                    {scheduleError}\n",
    "                  </div>\n",
    "                )}\n",
    "                <div className=\"flex gap-4 pt-4\">\n",
    "                  <button onClick={() => { setIsModalOpen(false); setScheduleError('') }} className=\"flex-1 py-2 font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition-all\">Cancel</button>\n",
    "                  <button\n",
    "                    onClick={validateAndSchedule}\n",
    "                    disabled={scheduleMutation.isLoading}\n",
    "                    className=\"flex-1 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-500 transition-all disabled:opacity-60 disabled:cursor-not-allowed\"\n",
    "                  >\n",
    "                    {scheduleMutation.isLoading ? 'Scheduling\u2026' : 'Schedule'}\n",
    "                  </button>\n",
    "                </div>\n",
]

# Replace lines 200-239 (1-indexed) = indices 199-238 (0-indexed)
new_lines = lines[:199] + new_modal_lines + lines[239:]

with open(filepath, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print(f'Done. Original: {len(lines)} lines. New: {len(new_lines)} lines.')

# Quick verification
with open(filepath, 'r', encoding='utf-8') as f:
    result = f.read()

checks = [
    'validateAndSchedule',
    'scheduleError',
    'Select Job (optional)',
    'Scheduling',
    'AlertCircle',
    'min={new Date()',
]
for c in checks:
    status = 'OK' if c in result else 'MISSING'
    print(f'  [{status}] {c}')
