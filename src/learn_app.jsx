/**
 * learn_app.jsx
 * 练习用的简化 App 组件，带“挖空”标记（__BLANK_n），你可以通过填空来熟悉项目结构和关键点。
 * 使用说明：打开此文件，按注释提示补全对应部分，然后在浏览器中运行并检查 UI 行为。
 */

import React, { useState, useEffect } from 'react';

/* __BLANK_1_IMPORTS__
   - 在此处导入需要的模块，例如 SRS 算法（generateSession）、任何页面/模块组件。
   例子（供参考，实际路径请对照项目结构）:
   import SRS from './core/SRSAlgorithm';
*/

// 简化的示例数据池（实际使用请替换为真实数据）
const SAMPLE_POOL = [
  { id: 'v1', title: 'bonjour', content: '你好' },
  { id: 'v2', title: 'merci', content: '谢谢' },
  { id: 'v3', title: 'au revoir', content: '再见' }
];

export default function LearnApp() {
  /* __BLANK_2_STATE__
     - 在此初始化 state，例如：sessionItems, dataLoaded, dailyGoal
     例子:
     const [session, setSession] = useState([]);
  */

  // TODO: 填写 state 初始化
  const [session, setSession] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [dailyGoal, setDailyGoal] = useState(3);

  useEffect(() => {
    async function buildSession() {
      /* __BLANK_3_LOAD__
         - 在这里调用 SRS 的 generateSession 或自定义选择逻辑来生成 session
         - 示例（参考）: const s = SRS.generateSession(SAMPLE_POOL, [], dailyGoal);
      */
      // 临时：直接使用 SAMPLE_POOL 的前 N 项作为 session
      const s = SAMPLE_POOL.slice(0, dailyGoal);
      setSession(s);
      setDataLoaded(true);
    }
    buildSession();
  }, [dailyGoal]);

  /* __BLANK_4_HANDLERS__
     - 填写答题处理函数，例如 markCorrect(itemId) / markWrong(itemId)
     - 这些函数通常会调用 calculateProgress 并更新存储
  */
  const markCorrect = (id) => {
    // TODO: 调用 SRS.calculateProgress 并保存结果
    console.log('markCorrect', id);
    // 简单示例：从 session 中移除已完成项
    setSession(prev => prev.filter(i => i.id !== id));
  };

  const markWrong = (id) => {
    console.log('markWrong', id);
    // 简单示例：不移除，模拟重置或降级
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-2">挖空练习 - LearnApp</h2>
      <p className="text-sm text-gray-600 mb-4">读取并补全文件中的 __BLANK_n 注释以实现完整功能。</p>

      {!dataLoaded && <div>加载中……</div>}

      {dataLoaded && (
        <div>
          <div className="mb-3">今日目标: {dailyGoal} 项</div>
          <ul className="space-y-2">
            {session.map(item => (
              <li key={item.id} className="p-2 border rounded flex justify-between items-center">
                <div>
                  <div className="font-medium">{item.title}</div>
                  <div className="text-sm text-gray-500">{item.content}</div>
                </div>
                <div className="space-x-2">
                  <button onClick={() => markWrong(item.id)} className="px-2 py-1 bg-red-500 text-white rounded">答错</button>
                  <button onClick={() => markCorrect(item.id)} className="px-2 py-1 bg-green-500 text-white rounded">答对</button>
                </div>
              </li>
            ))}
          </ul>
          {session.length === 0 && <div className="mt-4 text-sm text-gray-600">已完成今日所有项或会话为空。</div>}
        </div>
      )}
    </div>
  );
}
