import { getHeaders } from "../app/client/api";
import { ChatGPTApi } from "../app/client/platforms/openai";
import { useAccountStore } from "../app/store/account";
import { useAccessStore } from "../app/store/access";
import { ApiPath, OpenaiPath } from "../app/constant";
import { ACCOUNT_CHAT_HEADER } from "../app/config/site";

const pilotKey = "sk-" + "p".repeat(40);
const customKey = "sk-" + "c".repeat(40);
const original = useAccessStore.getState();

beforeEach(() => {
  useAccessStore.setState({
    pilotApiKey: pilotKey,
    openaiApiKey: customKey,
    openaiUrl: "https://custom.example/v1",
    useCustomConfig: true,
  });
  useAccountStore
    .getState()
    .setUser({ id: 701, username: "A", balanceUsd: 0.05 });
});

afterEach(() => {
  useAccountStore.getState().setUser(null);
  useAccessStore.setState(original);
});

it.each([OpenaiPath.ChatPath, OpenaiPath.ListModelPath])(
  "routes account %s through its own session despite saved legacy credentials",
  (subpath) => {
    const path = new ChatGPTApi().path(subpath);
    expect(path).toBe(`${ApiPath.OpenAI}/${subpath}`);
    expect(getHeaders(false, path)).toMatchObject({
      [ACCOUNT_CHAT_HEADER]: "701",
    });
    expect(getHeaders(false, path).Authorization).toBeUndefined();
    expect(useAccessStore.getState().pilotApiKey).toBe(pilotKey);
    expect(useAccessStore.getState().openaiApiKey).toBe(customKey);
  },
);

it("uses B's account after switching from A, even while A's pilot card remains saved", () => {
  useAccountStore
    .getState()
    .setUser({ id: 702, username: "B", balanceUsd: 0.01 });
  const path = new ChatGPTApi().path(OpenaiPath.ChatPath);
  expect(getHeaders(false, path)[ACCOUNT_CHAT_HEADER]).toBe("702");
  expect(getHeaders(false, path).Authorization).toBeUndefined();
});

it("keeps the saved pilot card usable after account logout", () => {
  useAccountStore.getState().setUser(null);
  const path = new ChatGPTApi().path(OpenaiPath.ChatPath);
  expect(path).toBe(`${ApiPath.OpenAI}/${OpenaiPath.ChatPath}`);
  expect(getHeaders(false, path).Authorization).toBe(`Bearer ${pilotKey}`);
  expect(getHeaders(false, path)[ACCOUNT_CHAT_HEADER]).toBeUndefined();
});

it("preserves custom connections for guests without a pilot card", () => {
  useAccountStore.getState().setUser(null);
  useAccessStore.setState({ pilotApiKey: "" });
  expect(new ChatGPTApi().path(OpenaiPath.ChatPath)).toBe(
    `https://custom.example/v1/${OpenaiPath.ChatPath}`,
  );
});
