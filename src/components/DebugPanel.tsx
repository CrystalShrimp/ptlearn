import React, { useMemo, useState } from 'react';
import { useSRS } from '../context/SRSContext';

const DebugPanel: React.FC = () => {
  const { timeOffset, getVirtualNow, debug_forwardTime, debug_setVirtualDate } = useSRS();

  const virtualNowIso = useMemo(() => new Date(getVirtualNow()).toISOString(), [getVirtualNow, timeOffset]);
  const [customDate, setCustomDate] = useState(() => virtualNowIso.slice(0, 16)); // yyyy-MM-ddTHH:mm

  // Time switching
  const handleForwardOneDay = () => {
    debug_forwardTime(1);
  };

  const handleResetNow = () => {
    debug_setVirtualDate(Date.now());
    setCustomDate(new Date().toISOString().slice(0, 16));
  };

  const handleApplyCustom = () => {
    const targetMs = new Date(customDate).getTime();
    if (Number.isFinite(targetMs)) {
      debug_setVirtualDate(targetMs);
    }
  };

  const handleForwardWeek = () => {
    debug_forwardTime(7);
  };

  const handleForwardMonth = () => {
    debug_forwardTime(30);
  };

  const handleBackwardDay = () => {
    debug_forwardTime(-1);
  };

  return (
    <div className="p-4 bg-gray-50 border rounded text-sm space-y-4">
      {/* Storage Section */}
      <div>
        <div className="mb-2 font-semibold text-base">📦 SRS 存储调试</div>
        <p className="text-xs text-gray-500 mb-3">管理SRS学习数据和虚拟时间偏移</p>
      </div>

      {/* Virtual Time Display */}
      <div className="bg-white border rounded p-3 space-y-2">
        <div className="text-xs font-semibold text-gray-700">虚拟时间信息</div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">当前虚拟时间：</span>
          <span className="px-2 py-1 bg-blue-50 border border-blue-200 rounded font-mono text-xs text-blue-900">{virtualNowIso}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">时间偏移（ms）：</span>
          <span className="px-2 py-1 bg-purple-50 border border-purple-200 rounded font-mono text-xs text-purple-900">{timeOffset}</span>
        </div>
      </div>

      {/* Time Switching Section */}
      <div className="bg-white border rounded p-3 space-y-3">
        <div className="text-xs font-semibold text-gray-700">⏰ 强制切换时间</div>

        {/* Quick buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleBackwardDay}
            className="px-2 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded text-xs font-semibold transition"
          >
            ← 后退1天
          </button>
          <button
            onClick={handleForwardOneDay}
            className="px-2 py-2 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition"
          >
            前进1天 →
          </button>
          <button
            onClick={handleForwardWeek}
            className="px-2 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs font-semibold transition"
          >
            前进1周 →
          </button>
          <button
            onClick={handleForwardMonth}
            className="px-2 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded text-xs font-semibold transition"
          >
            前进30天 →
          </button>
        </div>

        {/* Custom date input */}
        <div className="space-y-2 pt-2 border-t">
          <label className="text-xs text-gray-700 block font-semibold">自定义日期时间</label>
          <div className="flex gap-2 items-center">
            <input
              type="datetime-local"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-sm flex-1 focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={handleApplyCustom}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold transition"
            >
              应用
            </button>
          </div>
        </div>

        {/* Reset button */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleResetNow}
            className="flex-1 px-3 py-2 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition"
          >
            🔄 重置为当前时间
          </button>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-yellow-50 border border-yellow-200 rounded p-2 text-xs text-yellow-800">
        <strong>💡 提示：</strong> 时间切换后请返回主页重新进入学习模块以应用新的时间设置。
      </div>
    </div>
  );
};

export default DebugPanel;
