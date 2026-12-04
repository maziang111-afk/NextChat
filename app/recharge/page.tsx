import Link from "next/link";
import { RECHARGE_GUIDE_LABEL, SITE_NAME } from "../config/site";
import styles from "./recharge.module.scss";

export const metadata = { title: `${RECHARGE_GUIDE_LABEL} · ${SITE_NAME}` };

const RECHARGE_SHOP_URL =
  "https://www.idatariver.com/project/各有解-ai-个人账号充值兑换码-56f77cc4";

export default function RechargeGuide() {
  return (
    <main className={styles.guide} lang="zh-CN">
      <Link href="/#/chat">返回聊天</Link>
      <h1>{RECHARGE_GUIDE_LABEL}</h1>
      <h2>购买兑换码</h2>
      <p>
        <strong>请先登录 iDataRiver 再下单，勿用游客身份购买。</strong>
        店铺不发送取码邮件。知道下单联系方式的人也能查询游客订单。
        请保密保存订单号和订单链接，取码后尽快兑换。
      </p>
      <p>
        <a
          href={RECHARGE_SHOP_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            padding: "0.75rem 1.5rem",
            borderRadius: "0.5rem",
            background: "var(--primary)",
            color: "#fff",
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          购买兑换码（新窗口打开）
        </a>
      </p>
      <h2>三步完成个人充值</h2>
      <ol>
        <li>
          点击「购买兑换码」，登录店铺并选择面额。付款后返回订单页复制兑换码。
        </li>
        <li>
          返回本站，<Link href="/#/auth">登录或注册个人账号</Link>。
        </li>
        <li>在聊天左侧栏点击「兑换充值」，粘贴兑换码并确认，余额立即到账。</li>
      </ol>
      <p>
        找回兑换码时，请用下单账号登录 iDataRiver，打开
        <a
          href="https://www.idatariver.com/console/txn"
          target="_blank"
          rel="noopener noreferrer"
        >
          控制台的「交易」
        </a>
        ，选择「订单」，点击已完成的订单号。已付款请勿重复购买。
      </p>
      <p>
        个人充值额度绑定在个人账号下，与公共体验访问码及公共体验额度相互独立。
        兑换后请在侧栏核对最新余额，并妥善保管兑换码与购买订单。
      </p>
      <p>
        登录后，同源聊天使用个人余额。使用专属链接时，优先扣减该链接的额度。
      </p>
      <h2>用专属链接开聊</h2>
      <ol>
        <li>
          在浏览器打开试点管理员发给你的专属链接。首次使用会自动载入密钥。
        </li>
        <li>选择卡片支持的模型，输入消息并发送。无需注册或填写站点访问码。</li>
      </ol>
      <p>专属链接使用卡片自己的额度，与公共体验池分开。请妥善保管链接。</p>
      <p>专属链接的试点资格由管理员发放。</p>
      <h2>公共体验</h2>
      <p>
        在登录页展开共享访问码入口，可使用公共体验额度。公共池和个人余额独立。
      </p>
    </main>
  );
}
