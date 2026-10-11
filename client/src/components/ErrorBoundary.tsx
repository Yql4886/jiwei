import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** 出错时的标题，用于区分「整站」与「某个页面」 */
  title?: string;
}

interface State {
  error: Error | null;
}

/**
 * 全仓此前没有任何错误边界：任一路由在渲染期抛错，React 会把整棵树卸载成白屏，
 * 而且没有任何恢复入口。这里给出可恢复的兜底页。
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[积微] 页面渲染异常', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="page">
        <section className="glass-card error-card">
          <p className="eyebrow">出了点问题</p>
          <h1>{this.props.title ?? '这个页面没能正常显示'}</h1>
          <p className="muted">
            错误已记录。你的数据存在本机数据库里，不会因为这次异常丢失；可以先试着重试。
          </p>
          <p className="error-text">{error.message || '未知错误'}</p>
          <div className="sheet-actions">
            <button className="btn btn-primary btn-block" onClick={this.handleReset}>
              重试当前页
            </button>
            <button
              className="btn btn-ghost btn-block"
              onClick={() => window.location.assign('/')}
            >
              回到今日页
            </button>
          </div>
        </section>
      </div>
    );
  }
}
