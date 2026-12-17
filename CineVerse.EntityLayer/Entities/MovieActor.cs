using System;
using System.Collections.Generic;
using System.Text;

namespace CineVerse.EntityLayer.Entities
{
    public class MovieActor
    {
        public int MovieActorId { get; set; }
        public string CharacterName { get; set; }
        public int CastOrder { get; set; }
        public bool IsLeadingRole { get; set; }

        public int MovieId { get; set; }
        public Movie Movie { get; set; }

        public int ActorId { get; set; }
        public Actor Actor { get; set; }

    }
}
