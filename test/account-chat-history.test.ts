import { useAccountStore } from "../app/store/account";
import { useChatStore } from "../app/store/chat";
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
