import { useAccountStore } from "../app/store/account";
import {
  createMessage,
  importBrowserChats,
  useChatStore,
} from "../app/store/chat";
import { StoreKey } from "../app/constant";

it("keeps existing browser chats and each account's chats separate", async () => {
  const first = { id: 51, username: "first", balanceUsd: 0.05 };
  const second = { id: 52, username: "second", balanceUsd: 0.05 };
  const { setUser } = useAccountStore.getState();

  async function loadChats() {
    for (let attempt = 0; attempt < 20; attempt++) {
      const chat = useChatStore.getState();
      if (chat._hasHydrated) return chat;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    throw new Error("Chat history did not load");
  }

  const legacy = await loadChats();
  legacy.setLastInput("legacy draft");

  setUser(first);
  const firstChat = await loadChats();
  expect(firstChat.lastInput).toBe("");
  firstChat.setLastInput("first draft");
  firstChat.updateTargetSession(firstChat.currentSession(), (session) => {
    session.topic = "first conversation";
  });

  setUser(null);
  expect((await loadChats()).lastInput).toBe("legacy draft");

  setUser(second);
  const secondChat = await loadChats();
  expect(secondChat.lastInput).toBe("");
  expect(secondChat.currentSession().topic).not.toBe("first conversation");
  secondChat.setLastInput("second draft");

  firstChat.setLastInput("first account's late update");
  expect((await loadChats()).lastInput).toBe("second draft");

  setUser(first);
  const reopenedFirstChat = await loadChats();
  expect(reopenedFirstChat.currentSession().topic).toBe("first conversation");
  expect(reopenedFirstChat.lastInput).toBe("first account's late update");
  expect(localStorage.getItem(StoreKey.Chat)).toContain("legacy draft");
  expect(localStorage.getItem(`${StoreKey.Chat}:account:51`)).toContain(
    "first conversation",
  );
  expect(localStorage.getItem(`${StoreKey.Chat}:account:52`)).toContain(
    "second draft",
  );
  setUser(null);
});

it("copies legacy conversations only on request, without duplicates or sharing references", async () => {
  useAccountStore.getState().setUser(null);
  const legacy = useChatStore.getState();
  legacy.updateTargetSession(legacy.currentSession(), (session) => {
    session.topic = "legacy conversation";
    session.messages = [createMessage({ content: "old message" })];
  });
  const legacyId = legacy.currentSession().id;
  useAccountStore
    .getState()
    .setUser({ id: 53, username: "importer", balanceUsd: 0 });
  for (
    let attempt = 0;
    attempt < 20 && !useChatStore.getState()._hasHydrated;
    attempt++
  )
    await new Promise((resolve) => setTimeout(resolve, 0));
  expect(useChatStore.getState().sessions.some((s) => s.id === legacyId)).toBe(
    false,
  );
  expect(importBrowserChats()).toBe(1);
  expect(importBrowserChats()).toBe(0);
  const imported = useChatStore
    .getState()
    .sessions.find((s) => s.id === legacyId)!;
  expect(imported.messages[0].content).toBe("old message");
  expect(imported).not.toBe(legacy.currentSession());
  imported.messages[0].content = "changed copy";
  expect(legacy.currentSession().messages[0].content).toBe("old message");
  useAccountStore.getState().setUser(null);
  expect(() => importBrowserChats()).toThrow("请先登录");
});
