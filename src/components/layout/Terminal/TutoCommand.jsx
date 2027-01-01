const tutorial = [
  ["hover a book", "Display the book title when the cursor is over a book."],
  ["click a book", "Open the details section of the selected book."],
  ["click back", "Return to the main library view from the details section."],
  ["click 3D", "Open the 3D interactive page for the selected book."],
];

const TutoCommand = () => {
  return (
    <>
      {tutorial.map(([action, description]) => (
        <div key={action} className="flex align-items-start gap-2">
          <div className="flex-none w-6rem md:w-9rem">{action}</div>
          <div className="flex-1 min-w-0">{description}</div>
        </div>
      ))}
      <br />
    </>
  );
};

export default TutoCommand;
