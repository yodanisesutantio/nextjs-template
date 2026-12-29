const messages = [
  ["Maya", "Clara and Leo, save me a dance! I’m so happy for you both. ♡"],
  ["Ben & Sophie", "Here’s to more long walks, cold tea and stories that last all afternoon."],
  ["Aunt Rose", "Clara, I still remember you picking daisies in my garden. I’ll be bringing a handkerchief for the ceremony!"],
  ["Daniel", "To the happiest couple I know. See you on the dance floor!"],
  ["Nina", "Wishing you a lifetime of slow Sunday mornings together."],
  ["Oliver", "Leo, that little ring box was the best secret I’ve ever had to keep."],
  ["Grace", "So much love from Singapore! We’ll be cheering you on from afar."],
  ["Theo & June", "May your home always have music in the kitchen and room for one more at the table."],
  ["Isabel", "I knew it the minute I saw you two laughing together."],
  ["Sam", "I’ve been practising my dance moves. You’ve been warned!"],
  ["Ella", "A dozen daisies and a whole lifetime ahead. Congratulations!"],
  ["Uncle James", "It’s been a joy watching you grow together. We’re so proud of you."],
  ["Lily", "Can’t wait to hug you both!"],
  ["Aria & Max", "We’re counting down the days until we can raise a glass to you."],
  ["Felix", "May you always take the scenic route home."],
  ["Hana", "Sending love and prayers for a beautiful wedding day."],
  ["Lucas", "From our first double date to your wedding day. What a lovely adventure."],
  ["Anna", "Clara, you’ve found someone who laughs at every one of your jokes. Keep him!"],
  ["Jules", "Here’s to the next chapter, and plenty of beach picnics."],
  ["Grandma Joy", "Hold hands often, even when you’re old like me. All my love, always."],
];

export const sampleWishes = messages.map(([name, message], index) => ({
  id: -(index + 1),
  name,
  message,
  created: Date.now() - (index + 1) * 3600000,
}));
