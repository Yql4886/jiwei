import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

interface PageBackProps {
  /** 深链直入（本次会话还没有历史）时的落点 */
  fallbackTo: string;
  /** 按钮文字，例如「跑步」「雅思」 */
  label: string;
}

/**
 * 二级页面统一的返回方式（方案 §2.3）。
 *
 * 改造前全仓有 14 处 `<Link to="父路径">`，**0 处 `navigate(-1)`**——
 * 也就是说从深链进来点返回，用户会被送到列表页；而按浏览器返回手势
 * 却回到别处，两条路径不一致。
 *
 * 现在统一为：有历史就 `navigate(-1)`（与浏览器返回手势一致），
 * 没有历史（`location.key === 'default'`，深链直入）才回落到父路由。
 */
export default function PageBack({ fallbackTo, label }: PageBackProps) {
  const navigate = useNavigate();
  const location = useLocation();

  function goBack() {
    if (location.key && location.key !== 'default') {
      navigate(-1);
      return;
    }
    navigate(fallbackTo, { replace: true });
  }

  return (
    <button type="button" className="run-back" onClick={goBack} aria-label={`返回${label}`}>
      <ArrowLeft size={16} aria-hidden="true" />
      {label}
    </button>
  );
}
